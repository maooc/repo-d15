<template>
  <div class="app">
    <header class="app-header">
      <div class="header-left">
        <h1 class="app-title">图片标注质量检查器</h1>
        <span class="image-name">{{ store.imageInfo.name }}</span>
      </div>
      <div class="header-right">
        <button class="btn btn-secondary" @click="store.resetToOriginal">
          重置数据
        </button>
        <button class="btn btn-primary" @click="store.exportQualityReport">
          导出报告
        </button>
      </div>
    </header>

    <main class="app-main">
      <aside class="sidebar">
        <IssuePanel />
      </aside>

      <section class="content">
        <div class="canvas-wrapper">
          <AnnotationCanvas
            :max-width="800"
            :max-height="600"
            @select-annotation="handleSelectAnnotation"
          />
        </div>

        <div v-if="store.selectedAnnotation" class="annotation-details">
          <div class="details-header">
            <h3>标注详情</h3>
            <span class="annotation-id">{{ store.selectedAnnotation.id }}</span>
          </div>

          <div class="details-content">
            <div class="detail-row">
              <span class="detail-label">标签:</span>
              <span class="detail-value">{{ store.selectedAnnotation.label || '(未设置)' }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">置信度:</span>
              <span class="detail-value">{{ (store.selectedAnnotation.confidence * 100).toFixed(1) }}%</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">创建者:</span>
              <span class="detail-value">{{ store.selectedAnnotation.creator }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">位置:</span>
              <span class="detail-value">
                ({{ store.selectedAnnotation.bbox.x }}, {{ store.selectedAnnotation.bbox.y }})
              </span>
            </div>
            <div class="detail-row">
              <span class="detail-label">尺寸:</span>
              <span class="detail-value">
                {{ store.selectedAnnotation.bbox.width }} × {{ store.selectedAnnotation.bbox.height }}
              </span>
            </div>
          </div>

          <div v-if="store.selectedAnnotationIssues.length > 0" class="issues-section">
            <h4>检测到的问题</h4>
            <div
              v-for="issue in store.selectedAnnotationIssues"
              :key="issue.id"
              class="issue-tag"
              :style="{ borderColor: getIssueColor(issue.type), color: getIssueColor(issue.type) }"
            >
              {{ getIssueTypeName(issue.type) }}
            </div>
          </div>

          <div class="actions-section">
            <div v-if="hasMissingLabelIssue" class="fix-action">
              <label class="action-label">修复缺少标签:</label>
              <div class="label-select-group">
                <select
                  v-model="selectedLabel"
                  class="label-select"
                  @change="handleAddLabel"
                >
                  <option value="">选择标签...</option>
                  <option v-for="label in store.availableLabels" :key="label" :value="label">
                    {{ label }}
                  </option>
                </select>
                <input
                  v-model="customLabel"
                  type="text"
                  placeholder="或输入自定义标签"
                  class="custom-label-input"
                  @keydown.enter="handleAddCustomLabel"
                />
              </div>
            </div>

            <div v-if="hasOutOfBoundsOrDuplicateIssue" class="fix-action">
              <label class="action-label">删除问题标注:</label>
              <button class="btn btn-danger" @click="handleDeleteAnnotation">
                删除此标注
              </button>
              <p class="action-hint">
                此操作将永久删除该标注框，修复越界或重复问题。
              </p>
            </div>
          </div>
        </div>

        <div v-else class="no-selection">
          <p>点击标注框或左侧问题列表来查看详情</p>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAnnotationStore } from '@/stores/annotationStore'
import { getIssueColor } from '@/utils/qualityRules'
import type { IssueType } from '@/types'
import AnnotationCanvas from './components/AnnotationCanvas.vue'
import IssuePanel from './components/IssuePanel.vue'

const store = useAnnotationStore()
const selectedLabel = ref('')
const customLabel = ref('')

const issueTypeNames: Record<IssueType, string> = {
  too_small: '过小框',
  out_of_bounds: '越界框',
  duplicate: '重复框',
  missing_label: '缺少标签'
}

function getIssueTypeName(type: IssueType): string {
  return issueTypeNames[type] || type
}

const hasMissingLabelIssue = computed(() => {
  return store.selectedAnnotationIssues.some(i => i.type === 'missing_label')
})

const hasOutOfBoundsOrDuplicateIssue = computed(() => {
  return store.selectedAnnotationIssues.some(
    i => i.type === 'out_of_bounds' || i.type === 'duplicate'
  )
})

function handleSelectAnnotation(annotationId: string) {
  store.selectAnnotation(annotationId)
  selectedLabel.value = ''
  customLabel.value = ''
}

function handleAddLabel() {
  if (!selectedLabel.value || !store.selectedAnnotationId) return
  store.addLabelToAnnotation(store.selectedAnnotationId, selectedLabel.value)
  selectedLabel.value = ''
}

function handleAddCustomLabel() {
  if (!customLabel.value.trim() || !store.selectedAnnotationId) return
  const label = customLabel.value.trim()
  store.addLabelToAnnotation(store.selectedAnnotationId, label)
  customLabel.value = ''
}

function handleDeleteAnnotation() {
  if (!store.selectedAnnotationId) return
  if (confirm('确定要删除此标注吗？此操作无法撤销。')) {
    store.deleteAnnotation(store.selectedAnnotationId)
  }
}
</script>

<style scoped>
.app {
  min-height: 100vh;
  background: #0f172a;
  color: #f1f5f9;
  display: flex;
  flex-direction: column;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.app-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #f8fafc;
}

.image-name {
  font-size: 13px;
  color: #94a3b8;
  background: #334155;
  padding: 4px 12px;
  border-radius: 4px;
}

.header-right {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: #3b82f6;
  color: #fff;
}

.btn-primary:hover {
  background: #2563eb;
}

.btn-secondary {
  background: #475569;
  color: #e2e8f0;
}

.btn-secondary:hover {
  background: #64748b;
}

.btn-danger {
  background: #dc2626;
  color: #fff;
}

.btn-danger:hover {
  background: #b91c1c;
}

.app-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.sidebar {
  width: 320px;
  min-width: 320px;
  padding: 16px;
  border-right: 1px solid #334155;
  display: flex;
  flex-direction: column;
}

.content {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.canvas-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.annotation-details {
  background: #1e293b;
  border-radius: 8px;
  padding: 20px;
  border: 1px solid #334155;
}

.details-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #334155;
}

.details-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.annotation-id {
  font-size: 12px;
  color: #64748b;
  font-family: monospace;
}

.details-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 12px;
  color: #64748b;
}

.detail-value {
  font-size: 14px;
  font-weight: 500;
  color: #e2e8f0;
}

.issues-section {
  margin-bottom: 20px;
  padding-top: 16px;
  border-top: 1px solid #334155;
}

.issues-section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #94a3b8;
}

.issue-tag {
  display: inline-block;
  padding: 4px 12px;
  margin-right: 8px;
  margin-bottom: 8px;
  border: 1px solid;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.actions-section {
  padding-top: 16px;
  border-top: 1px solid #334155;
}

.fix-action {
  margin-bottom: 20px;
}

.fix-action:last-child {
  margin-bottom: 0;
}

.action-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #e2e8f0;
}

.label-select-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.label-select {
  padding: 8px 12px;
  border: 1px solid #475569;
  border-radius: 6px;
  background: #334155;
  color: #e2e8f0;
  font-size: 14px;
  min-width: 150px;
  cursor: pointer;
}

.label-select:focus {
  outline: none;
  border-color: #3b82f6;
}

.custom-label-input {
  padding: 8px 12px;
  border: 1px solid #475569;
  border-radius: 6px;
  background: #334155;
  color: #e2e8f0;
  font-size: 14px;
  min-width: 180px;
}

.custom-label-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.custom-label-input::placeholder {
  color: #64748b;
}

.action-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #64748b;
}

.no-selection {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #64748b;
  font-size: 14px;
}

@media (max-width: 1024px) {
  .app-main {
    flex-direction: column;
    overflow: auto;
  }

  .sidebar {
    width: 100%;
    min-width: auto;
    max-height: 40vh;
    border-right: none;
    border-bottom: 1px solid #334155;
    flex-shrink: 0;
  }

  .content {
    overflow: visible;
    min-height: 0;
  }
}

@media (max-width: 768px) {
  .app-header {
    flex-direction: column;
    gap: 12px;
    padding: 12px 16px;
  }

  .header-left {
    flex-wrap: wrap;
    justify-content: center;
  }

  .app-title {
    font-size: 16px;
  }

  .header-right {
    width: 100%;
    justify-content: center;
  }

  .btn {
    padding: 10px 16px;
    font-size: 13px;
    flex: 1;
  }

  .canvas-wrapper {
    margin: 0 -16px 16px -16px;
    padding: 0;
    overflow-x: auto;
    justify-content: flex-start;
  }

  .sidebar {
    max-height: 50vh;
    padding: 12px;
  }

  .annotation-details {
    padding: 16px;
  }

  .details-content {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .label-select-group {
    flex-direction: column;
  }

  .label-select,
  .custom-label-input {
    width: 100%;
    min-width: auto;
  }
}

@media (max-width: 480px) {
  .app-title {
    font-size: 14px;
  }

  .image-name {
    font-size: 11px;
    padding: 3px 8px;
  }

  .details-content {
    grid-template-columns: 1fr;
  }

  .sidebar {
    max-height: 45vh;
  }
}
</style>
