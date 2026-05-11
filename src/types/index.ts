export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface Annotation {
  id: string
  label: string | null
  confidence: number
  creator: string
  createdAt: string
  bbox: BoundingBox
}

export type IssueType = 'too_small' | 'out_of_bounds' | 'duplicate' | 'missing_label'

export interface Issue {
  id: string
  type: IssueType
  annotationId: string
  relatedAnnotationId?: string
  description: string
  severity: 'low' | 'medium' | 'high'
}

export interface ImageInfo {
  id: string
  url: string
  width: number
  height: number
  name: string
}

export interface IssueStats {
  type: IssueType
  count: number
  description: string
  color: string
}

export interface QualityReport {
  reportId: string
  generatedAt: string
  imageInfo: ImageInfo
  totalAnnotations: number
  issues: Issue[]
  issueStats: IssueStats[]
  fixHistory: FixRecord[]
}

export interface FixRecord {
  id: string
  issueId: string
  action: 'add_label' | 'delete_annotation'
  annotationId: string
  timestamp: string
  details: Record<string, unknown>
}
