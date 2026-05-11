import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Annotation, FixRecord, ImageInfo, Issue, IssueStats, QualityReport, IssueType } from '@/types'
import { mockAnnotations, mockImage, initialLabels } from '@/data/mockData'
import { scanQuality, getIssueStats, getAnnotationPrimaryColor, type RuleConfig } from '@/utils/qualityRules'

const STORAGE_KEY = 'annotation_checker_state'

interface StoreState {
  imageInfo: ImageInfo
  annotations: Annotation[]
  issues: Issue[]
  fixHistory: FixRecord[]
  selectedAnnotationId: string | null
  selectedIssueId: string | null
  selectedIssueType: IssueType | null
  ruleConfig: RuleConfig
  availableLabels: string[]
}

function loadFromStorage(): Partial<StoreState> | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.error('Failed to load from localStorage:', e)
  }
  return null
}

function saveToStorage(state: Partial<StoreState>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

export const useAnnotationStore = defineStore('annotation', () => {
  const imageInfo = ref<ImageInfo>(mockImage)
  const annotations = ref<Annotation[]>([...mockAnnotations])
  const issues = ref<Issue[]>([])
  const fixHistory = ref<FixRecord[]>([])
  const selectedAnnotationId = ref<string | null>(null)
  const selectedIssueId = ref<string | null>(null)
  const selectedIssueType = ref<IssueType | null>(null)
  const ruleConfig = ref<RuleConfig>({
    minWidth: 10,
    minHeight: 10,
    iouThreshold: 0.8
  })
  const availableLabels = ref<string[]>([...initialLabels])

  const storedData = loadFromStorage()
  if (storedData) {
    if (storedData.annotations) annotations.value = storedData.annotations
    if (storedData.fixHistory) fixHistory.value = storedData.fixHistory
    if (storedData.ruleConfig) ruleConfig.value = storedData.ruleConfig
    if (storedData.availableLabels) availableLabels.value = storedData.availableLabels
  }

  function updateIssues() {
    issues.value = scanQuality(annotations.value, imageInfo.value, ruleConfig.value)
  }

  updateIssues()

  watch(
    [annotations, ruleConfig],
    () => {
      updateIssues()
      saveToStorage({
        annotations: annotations.value,
        fixHistory: fixHistory.value,
        ruleConfig: ruleConfig.value,
        availableLabels: availableLabels.value
      })
    },
    { deep: true }
  )

  const issueStats = computed<IssueStats[]>(() => {
    return getIssueStats(issues.value)
  })

  const totalIssues = computed(() => issues.value.length)
  const totalAnnotations = computed(() => annotations.value.length)
  const validAnnotations = computed(() => {
    return annotations.value.filter(ann => {
      const annIssues = issues.value.filter(i => i.annotationId === ann.id)
      return annIssues.length === 0
    }).length
  })

  const selectedAnnotation = computed(() => {
    if (!selectedAnnotationId.value) return null
    return annotations.value.find(a => a.id === selectedAnnotationId.value) || null
  })

  const selectedAnnotationIssues = computed(() => {
    if (!selectedAnnotationId.value) return []
    return issues.value.filter(i => i.annotationId === selectedAnnotationId.value)
  })

  const filteredIssues = computed(() => {
    if (!selectedIssueType.value) return issues.value
    return issues.value.filter(i => i.type === selectedIssueType.value)
  })

  function getAnnotationColor(annotationId: string): string {
    return getAnnotationPrimaryColor(annotationId, issues.value)
  }

  function selectAnnotation(annotationId: string | null) {
    selectedAnnotationId.value = annotationId
    if (annotationId) {
      const relatedIssue = issues.value.find(i => i.annotationId === annotationId)
      selectedIssueId.value = relatedIssue?.id || null
    }
  }

  function selectIssue(issueId: string) {
    selectedIssueId.value = issueId
    const issue = issues.value.find(i => i.id === issueId)
    if (issue) {
      selectedAnnotationId.value = issue.annotationId
    }
  }

  function selectIssueType(type: IssueType | null) {
    selectedIssueType.value = type
  }

  function addLabelToAnnotation(annotationId: string, label: string) {
    const annotation = annotations.value.find(a => a.id === annotationId)
    if (!annotation) return

    const labelIssues = issues.value.filter(
      i => i.type === 'missing_label' && i.annotationId === annotationId
    )

    annotation.label = label

    const fixRecord: FixRecord = {
      id: `fix_${Date.now()}`,
      issueId: labelIssues.length > 0 ? labelIssues[0].id : `issue_${Date.now()}`,
      action: 'add_label',
      annotationId,
      timestamp: new Date().toISOString(),
      details: {
        oldLabel: null,
        newLabel: label
      }
    }

    fixHistory.value.push(fixRecord)

    if (!availableLabels.value.includes(label)) {
      availableLabels.value.push(label)
    }
  }

  function deleteAnnotation(annotationId: string) {
    const annotation = annotations.value.find(a => a.id === annotationId)
    if (!annotation) return

    const relatedIssues = issues.value.filter(i => i.annotationId === annotationId)

    const fixRecord: FixRecord = {
      id: `fix_${Date.now()}`,
      issueId: relatedIssues.length > 0 ? relatedIssues[0].id : `issue_${Date.now()}`,
      action: 'delete_annotation',
      annotationId,
      timestamp: new Date().toISOString(),
      details: {
        annotation: { ...annotation }
      }
    }

    fixHistory.value.push(fixRecord)

    const index = annotations.value.findIndex(a => a.id === annotationId)
    if (index !== -1) {
      annotations.value.splice(index, 1)
    }

    if (selectedAnnotationId.value === annotationId) {
      selectedAnnotationId.value = null
      selectedIssueId.value = null
    }
  }

  function generateQualityReport(): QualityReport {
    return {
      reportId: `report_${Date.now()}`,
      generatedAt: new Date().toISOString(),
      imageInfo: { ...imageInfo.value },
      totalAnnotations: annotations.value.length,
      issues: issues.value.map(i => ({ ...i })),
      issueStats: issueStats.value.map(s => ({ ...s })),
      fixHistory: fixHistory.value.map(f => ({ ...f }))
    }
  }

  function exportQualityReport() {
    const report = generateQualityReport()
    const jsonStr = JSON.stringify(report, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = `quality_report_${Date.now()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function resetToOriginal() {
    annotations.value = [...mockAnnotations]
    fixHistory.value = []
    selectedAnnotationId.value = null
    selectedIssueId.value = null
    selectedIssueType.value = null
    localStorage.removeItem(STORAGE_KEY)
  }

  return {
    imageInfo,
    annotations,
    issues,
    fixHistory,
    selectedAnnotationId,
    selectedIssueId,
    selectedIssueType,
    ruleConfig,
    availableLabels,
    issueStats,
    totalIssues,
    totalAnnotations,
    validAnnotations,
    selectedAnnotation,
    selectedAnnotationIssues,
    filteredIssues,
    getAnnotationColor,
    selectAnnotation,
    selectIssue,
    selectIssueType,
    addLabelToAnnotation,
    deleteAnnotation,
    generateQualityReport,
    exportQualityReport,
    resetToOriginal,
    updateIssues
  }
})
