import type { Annotation, ImageInfo, Issue, IssueStats, IssueType } from '@/types'

export interface RuleConfig {
  minWidth: number
  minHeight: number
  iouThreshold: number
}

const DEFAULT_CONFIG: RuleConfig = {
  minWidth: 10,
  minHeight: 10,
  iouThreshold: 0.8
}

const ISSUE_CONFIG: Record<IssueType, { description: string; color: string; severity: 'low' | 'medium' | 'high' }> = {
  too_small: {
    description: '过小框',
    color: '#ff9800',
    severity: 'medium'
  },
  out_of_bounds: {
    description: '越界框',
    color: '#f44336',
    severity: 'high'
  },
  duplicate: {
    description: '重复框',
    color: '#e91e63',
    severity: 'medium'
  },
  missing_label: {
    description: '缺少标签',
    color: '#9c27b0',
    severity: 'high'
  }
}

export function getIssueStats(issues: Issue[]): IssueStats[] {
  const stats: Record<IssueType, number> = {
    too_small: 0,
    out_of_bounds: 0,
    duplicate: 0,
    missing_label: 0
  }

  issues.forEach(issue => {
    stats[issue.type]++
  })

  return Object.entries(stats).map(([type, count]) => ({
    type: type as IssueType,
    count,
    description: ISSUE_CONFIG[type as IssueType].description,
    color: ISSUE_CONFIG[type as IssueType].color
  }))
}

export function getIssueColor(type: IssueType): string {
  return ISSUE_CONFIG[type].color
}

export function isTooSmall(
  annotation: Annotation,
  config: Partial<RuleConfig> = {}
): boolean {
  const { minWidth, minHeight } = { ...DEFAULT_CONFIG, ...config }
  return annotation.bbox.width < minWidth || annotation.bbox.height < minHeight
}

export function isOutOfBounds(
  annotation: Annotation,
  imageInfo: ImageInfo
): boolean {
  const { x, y, width, height } = annotation.bbox
  const { width: imgWidth, height: imgHeight } = imageInfo

  return x < 0 || y < 0 || x + width > imgWidth || y + height > imgHeight
}

export function calculateIoU(bbox1: Annotation['bbox'], bbox2: Annotation['bbox']): number {
  const x1 = Math.max(bbox1.x, bbox2.x)
  const y1 = Math.max(bbox1.y, bbox2.y)
  const x2 = Math.min(bbox1.x + bbox1.width, bbox2.x + bbox2.width)
  const y2 = Math.min(bbox1.y + bbox1.height, bbox2.y + bbox2.height)

  if (x1 >= x2 || y1 >= y2) {
    return 0
  }

  const intersectionArea = (x2 - x1) * (y2 - y1)
  const area1 = bbox1.width * bbox1.height
  const area2 = bbox2.width * bbox2.height
  const unionArea = area1 + area2 - intersectionArea

  return intersectionArea / unionArea
}

export function findDuplicates(
  annotations: Annotation[],
  config: Partial<RuleConfig> = {}
): Map<string, string[]> {
  const { iouThreshold } = { ...DEFAULT_CONFIG, ...config }
  const duplicateMap = new Map<string, string[]>()
  const processed = new Set<string>()

  for (let i = 0; i < annotations.length; i++) {
    const ann1 = annotations[i]
    if (processed.has(ann1.id)) continue

    const duplicates: string[] = []

    for (let j = i + 1; j < annotations.length; j++) {
      const ann2 = annotations[j]
      if (processed.has(ann2.id)) continue

      const iou = calculateIoU(ann1.bbox, ann2.bbox)
      if (iou >= iouThreshold) {
        duplicates.push(ann2.id)
        processed.add(ann2.id)
      }
    }

    if (duplicates.length > 0) {
      duplicateMap.set(ann1.id, duplicates)
      processed.add(ann1.id)
    }
  }

  return duplicateMap
}

export function hasMissingLabel(annotation: Annotation): boolean {
  return annotation.label === null || annotation.label === undefined || annotation.label.trim() === ''
}

export function scanQuality(
  annotations: Annotation[],
  imageInfo: ImageInfo,
  config: Partial<RuleConfig> = {}
): Issue[] {
  const issues: Issue[] = []
  let issueIdCounter = 1

  const processedDuplicates = new Set<string>()
  const duplicateMap = findDuplicates(annotations, config)

  duplicateMap.forEach((duplicates, mainId) => {
    const mainAnnotation = annotations.find(a => a.id === mainId)
    if (!mainAnnotation) return

    issues.push({
      id: `issue_${issueIdCounter++}`,
      type: 'duplicate',
      annotationId: mainId,
      relatedAnnotationId: duplicates[0],
      description: `与 ${duplicates.length} 个其他标注框高度重叠 (IoU >= ${config.iouThreshold || DEFAULT_CONFIG.iouThreshold})`,
      severity: ISSUE_CONFIG.duplicate.severity
    })

    duplicates.forEach(dupId => {
      if (!processedDuplicates.has(dupId)) {
        processedDuplicates.add(dupId)
        issues.push({
          id: `issue_${issueIdCounter++}`,
          type: 'duplicate',
          annotationId: dupId,
          relatedAnnotationId: mainId,
          description: '与其他标注框高度重叠',
          severity: ISSUE_CONFIG.duplicate.severity
        })
      }
    })
  })

  annotations.forEach(annotation => {
    if (hasMissingLabel(annotation)) {
      issues.push({
        id: `issue_${issueIdCounter++}`,
        type: 'missing_label',
        annotationId: annotation.id,
        description: '标注框缺少分类标签',
        severity: ISSUE_CONFIG.missing_label.severity
      })
    }

    if (isTooSmall(annotation, config)) {
      issues.push({
        id: `issue_${issueIdCounter++}`,
        type: 'too_small',
        annotationId: annotation.id,
        description: `标注框尺寸过小 (宽: ${annotation.bbox.width}, 高: ${annotation.bbox.height})，最小要求: 宽${config.minWidth || DEFAULT_CONFIG.minWidth}x高${config.minHeight || DEFAULT_CONFIG.minHeight}`,
        severity: ISSUE_CONFIG.too_small.severity
      })
    }

    if (isOutOfBounds(annotation, imageInfo)) {
      issues.push({
        id: `issue_${issueIdCounter++}`,
        type: 'out_of_bounds',
        annotationId: annotation.id,
        description: `标注框越界 (位置: [${annotation.bbox.x}, ${annotation.bbox.y}], 尺寸: ${annotation.bbox.width}x${annotation.bbox.height})，图片尺寸: ${imageInfo.width}x${imageInfo.height}`,
        severity: ISSUE_CONFIG.out_of_bounds.severity
      })
    }
  })

  return issues
}

export function getAnnotationIssues(annotationId: string, issues: Issue[]): Issue[] {
  return issues.filter(issue => issue.annotationId === annotationId)
}

export function getAnnotationIssueTypes(annotationId: string, issues: Issue[]): IssueType[] {
  return getAnnotationIssues(annotationId, issues).map(issue => issue.type)
}

export function getAnnotationPrimaryColor(annotationId: string, issues: Issue[]): string {
  const annotationIssues = getAnnotationIssues(annotationId, issues)
  if (annotationIssues.length === 0) {
    return '#4caf50'
  }

  const priority: IssueType[] = ['out_of_bounds', 'missing_label', 'duplicate', 'too_small']
  for (const type of priority) {
    if (annotationIssues.some(i => i.type === type)) {
      return getIssueColor(type)
    }
  }

  return getIssueColor(annotationIssues[0].type)
}
