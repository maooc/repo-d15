import type { Annotation, ImageInfo } from '@/types'

export const mockImage: ImageInfo = {
  id: 'img_001',
  url: '/placeholder-street.svg',
  width: 800,
  height: 600,
  name: 'street_scene_001.svg'
}

export const mockAnnotations: Annotation[] = [
  {
    id: 'ann_001',
    label: 'car',
    confidence: 0.95,
    creator: 'annotator_a',
    createdAt: '2026-04-27T10:30:00Z',
    bbox: { x: 100, y: 200, width: 150, height: 80 }
  },
  {
    id: 'ann_002',
    label: 'pedestrian',
    confidence: 0.88,
    creator: 'annotator_a',
    createdAt: '2026-04-27T10:31:00Z',
    bbox: { x: 300, y: 350, width: 30, height: 60 }
  },
  {
    id: 'ann_003',
    label: null,
    confidence: 0.75,
    creator: 'annotator_b',
    createdAt: '2026-04-27T10:32:00Z',
    bbox: { x: 450, y: 150, width: 80, height: 80 }
  },
  {
    id: 'ann_004',
    label: 'traffic_light',
    confidence: 0.92,
    creator: 'annotator_b',
    createdAt: '2026-04-27T10:33:00Z',
    bbox: { x: -10, y: 50, width: 40, height: 80 }
  },
  {
    id: 'ann_005',
    label: 'car',
    confidence: 0.96,
    creator: 'annotator_c',
    createdAt: '2026-04-27T10:34:00Z',
    bbox: { x: 102, y: 202, width: 148, height: 78 }
  },
  {
    id: 'ann_006',
    label: 'sign',
    confidence: 0.60,
    creator: 'annotator_c',
    createdAt: '2026-04-27T10:35:00Z',
    bbox: { x: 600, y: 400, width: 5, height: 5 }
  },
  {
    id: 'ann_007',
    label: 'bus',
    confidence: 0.85,
    creator: 'annotator_a',
    createdAt: '2026-04-27T10:36:00Z',
    bbox: { x: 550, y: 180, width: 300, height: 120 }
  },
  {
    id: 'ann_008',
    label: null,
    confidence: 0.55,
    creator: 'annotator_b',
    createdAt: '2026-04-27T10:37:00Z',
    bbox: { x: 200, y: 100, width: 60, height: 40 }
  },
  {
    id: 'ann_009',
    label: 'bicycle',
    confidence: 0.70,
    creator: 'annotator_c',
    createdAt: '2026-04-27T10:38:00Z',
    bbox: { x: 850, y: 500, width: 40, height: 60 }
  }
]

export const initialLabels = [
  'car',
  'pedestrian',
  'bicycle',
  'bus',
  'truck',
  'traffic_light',
  'sign',
  'motorcycle',
  'animal',
  'other'
]
