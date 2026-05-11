<template>
  <div class="canvas-container" ref="containerRef">
    <canvas
      ref="canvasRef"
      :width="canvasWidth"
      :height="canvasHeight"
      @click="handleCanvasClick"
      @mousemove="handleCanvasMouseMove"
    ></canvas>
    <div v-if="loading" class="loading-overlay">
      <span>加载图片中...</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useAnnotationStore } from '@/stores/annotationStore'
import { getAnnotationIssues } from '@/utils/qualityRules'

const props = defineProps<{
  maxWidth?: number
  maxHeight?: number
}>()

const emit = defineEmits<{
  (e: 'select-annotation', annotationId: string): void
  (e: 'hover-annotation', annotationId: string | null): void
}>()

const store = useAnnotationStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const image = ref<HTMLImageElement | null>(null)
const loading = ref(true)
const hoveredAnnotationId = ref<string | null>(null)

const scale = ref(1)

const canvasWidth = computed(() => store.imageInfo.width * scale.value)
const canvasHeight = computed(() => store.imageInfo.height * scale.value)

function loadImage() {
  loading.value = true
  const img = new Image()
  img.onload = () => {
    image.value = img
    loading.value = false
    calculateScale()
    nextTick(() => draw())
  }
  img.onerror = () => {
    console.error('Failed to load image')
    loading.value = false
  }
  img.src = store.imageInfo.url
}

function calculateScale() {
  const container = containerRef.value
  const parentWidth = container?.parentElement
    ? container.parentElement.clientWidth - 32
    : (props.maxWidth || 800)

  const maxW = Math.min(props.maxWidth || 800, parentWidth)
  const maxH = props.maxHeight || 600
  const imgW = store.imageInfo.width
  const imgH = store.imageInfo.height

  const scaleX = maxW / imgW
  const scaleY = maxH / imgH
  scale.value = Math.min(scaleX, scaleY, 1)
}

function handleResize() {
  calculateScale()
  nextTick(() => draw())
}

function draw() {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value)

  if (image.value) {
    ctx.drawImage(image.value, 0, 0, canvasWidth.value, canvasHeight.value)
  } else {
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(0, 0, canvasWidth.value, canvasHeight.value)
    ctx.fillStyle = '#9ca3af'
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('图片加载中...', canvasWidth.value / 2, canvasHeight.value / 2)
  }

  store.annotations.forEach(annotation => {
    const { x, y, width, height } = annotation.bbox
    const scaledX = x * scale.value
    const scaledY = y * scale.value
    const scaledW = width * scale.value
    const scaledH = height * scale.value

    const isSelected = store.selectedAnnotationId === annotation.id
    const isHovered = hoveredAnnotationId.value === annotation.id
    const issues = getAnnotationIssues(annotation.id, store.issues)
    const hasIssues = issues.length > 0
    const color = store.getAnnotationColor(annotation.id)

    ctx.strokeStyle = isSelected ? '#ffffff' : isHovered ? '#fbbf24' : color
    ctx.lineWidth = isSelected ? 3 : isHovered ? 2.5 : 2
    ctx.setLineDash(isSelected ? [5, 5] : [])

    ctx.strokeRect(scaledX, scaledY, scaledW, scaledH)

    if (hasIssues || isSelected) {
      ctx.fillStyle = isSelected ? 'rgba(255, 255, 255, 0.15)' : `${color}20`
      ctx.fillRect(scaledX, scaledY, scaledW, scaledH)
    }

    if (annotation.label || hasIssues) {
      const label = annotation.label || '未标记'
      const text = `${label} (${(annotation.confidence * 100).toFixed(0)}%)`

      ctx.font = 'bold 12px sans-serif'
      const textMetrics = ctx.measureText(text)
      const labelHeight = 18
      const labelWidth = textMetrics.width + 8

      ctx.fillStyle = color
      ctx.fillRect(scaledX, scaledY - labelHeight - 2, labelWidth, labelHeight)

      ctx.fillStyle = '#ffffff'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, scaledX + 4, scaledY - labelHeight / 2 - 2)
    }
  })

  ctx.setLineDash([])
}

function getAnnotationAtPoint(clientX: number, clientY: number): string | null {
  const canvas = canvasRef.value
  if (!canvas) return null

  const rect = canvas.getBoundingClientRect()
  const x = (clientX - rect.left) / scale.value
  const y = (clientY - rect.top) / scale.value

  for (let i = store.annotations.length - 1; i >= 0; i--) {
    const annotation = store.annotations[i]
    const bbox = annotation.bbox
    if (
      x >= bbox.x &&
      x <= bbox.x + bbox.width &&
      y >= bbox.y &&
      y <= bbox.y + bbox.height
    ) {
      return annotation.id
    }
  }

  return null
}

function handleCanvasClick(event: MouseEvent) {
  const annotationId = getAnnotationAtPoint(event.clientX, event.clientY)
  if (annotationId) {
    emit('select-annotation', annotationId)
  } else {
    store.selectAnnotation(null)
  }
}

function handleCanvasMouseMove(event: MouseEvent) {
  const annotationId = getAnnotationAtPoint(event.clientX, event.clientY)
  hoveredAnnotationId.value = annotationId
  emit('hover-annotation', annotationId)
  draw()
}

watch(
  () => [store.annotations, store.selectedAnnotationId, store.issues],
  () => {
    nextTick(() => draw())
  },
  { deep: true }
)

onMounted(() => {
  loadImage()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.canvas-container {
  position: relative;
  display: inline-block;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  max-width: 100%;
  box-sizing: border-box;
}

canvas {
  display: block;
  cursor: crosshair;
  background: #1f2937;
  max-width: 100%;
  height: auto;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
}

@media (max-width: 768px) {
  .canvas-container {
    display: block;
    border-radius: 0;
    box-shadow: none;
  }
}
</style>
