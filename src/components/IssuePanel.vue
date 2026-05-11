<template>
  <div class="issue-panel">
    <div class="panel-header">
      <h3>质量检查问题</h3>
      <div class="stats-summary">
        <span class="total-issues">{{ store.totalIssues }} 个问题</span>
        <span class="total-annotations">{{ store.validAnnotations }}/{{ store.totalAnnotations }} 有效</span>
      </div>
    </div>

    <div class="issue-types">
      <button
        v-for="stat in store.issueStats"
        :key="stat.type"
        class="type-btn"
        :class="{ active: store.selectedIssueType === stat.type }"
        :style="{ '--accent-color': stat.color }"
        @click="toggleIssueType(stat.type)"
      >
        <span class="type-count">{{ stat.count }}</span>
        <span class="type-name">{{ stat.description }}</span>
      </button>
      <button
        v-if="store.selectedIssueType !== null"
        class="type-btn clear-filter"
        @click="clearFilter"
      >
        <span class="type-name">显示全部</span>
      </button>
    </div>

    <div class="issue-list">
      <div
        v-if="store.filteredIssues.length === 0"
        class="empty-state"
      >
        <p>没有检测到问题</p>
      </div>
      <div
        v-else
        v-for="issue in store.filteredIssues"
        :key="issue.id"
        class="issue-item"
        :class="{
          selected: store.selectedIssueId === issue.id,
          'severity-high': issue.severity === 'high',
          'severity-medium': issue.severity === 'medium',
          'severity-low': issue.severity === 'low'
        }"
        @click="selectIssue(issue.id)"
      >
        <div class="issue-header">
          <span class="issue-type" :style="{ color: getIssueColor(issue.type) }">
            {{ getIssueTypeName(issue.type) }}
          </span>
          <span class="issue-severity" :class="`severity-${issue.severity}`">
            {{ issue.severity === 'high' ? '高' : issue.severity === 'medium' ? '中' : '低' }}
          </span>
        </div>
        <p class="issue-description">{{ issue.description }}</p>
        <div class="issue-annotation">
          <span class="label">标注:</span>
          <span class="value">{{ getAnnotationLabel(issue.annotationId) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAnnotationStore } from '@/stores/annotationStore'
import { getIssueColor } from '@/utils/qualityRules'
import type { IssueType } from '@/types'

const store = useAnnotationStore()

const issueTypeNames: Record<IssueType, string> = {
  too_small: '过小框',
  out_of_bounds: '越界框',
  duplicate: '重复框',
  missing_label: '缺少标签'
}

function getIssueTypeName(type: IssueType): string {
  return issueTypeNames[type] || type
}

function getAnnotationLabel(annotationId: string): string {
  const annotation = store.annotations.find(a => a.id === annotationId)
  if (!annotation) return '未知'
  return annotation.label || '(未标记)'
}

function toggleIssueType(type: IssueType) {
  if (store.selectedIssueType === type) {
    store.selectIssueType(null)
  } else {
    store.selectIssueType(type)
  }
}

function clearFilter() {
  store.selectIssueType(null)
}

function selectIssue(issueId: string) {
  store.selectIssue(issueId)
}
</script>

<style scoped>
.issue-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1f2937;
  border-radius: 8px;
  overflow: hidden;
}

.panel-header {
  padding: 16px;
  border-bottom: 1px solid #374151;
}

.panel-header h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #f9fafb;
}

.stats-summary {
  display: flex;
  gap: 16px;
  font-size: 12px;
}

.total-issues {
  color: #ef4444;
  font-weight: 500;
}

.total-annotations {
  color: #10b981;
  font-weight: 500;
}

.issue-types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid #374151;
  background: #111827;
}

.type-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid #374151;
  border-radius: 6px;
  background: #1f2937;
  color: #d1d5db;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.type-btn:hover {
  background: #374151;
  border-color: #4b5563;
}

.type-btn.active {
  background: var(--accent-color);
  border-color: var(--accent-color);
  color: #fff;
}

.type-btn.clear-filter {
  background: #374151;
}

.type-count {
  font-weight: 600;
}

.issue-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #6b7280;
  font-size: 14px;
}

.issue-item {
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 6px;
  background: #111827;
  border: 1px solid #374151;
  cursor: pointer;
  transition: all 0.2s;
}

.issue-item:hover {
  background: #1f2937;
  border-color: #4b5563;
}

.issue-item.selected {
  background: #1e3a5f;
  border-color: #3b82f6;
}

.issue-item.severity-high {
  border-left: 3px solid #ef4444;
}

.issue-item.severity-medium {
  border-left: 3px solid #f59e0b;
}

.issue-item.severity-low {
  border-left: 3px solid #10b981;
}

.issue-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.issue-type {
  font-weight: 600;
  font-size: 13px;
}

.issue-severity {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.issue-severity.severity-high {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.issue-severity.severity-medium {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}

.issue-severity.severity-low {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.issue-description {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #9ca3af;
  line-height: 1.5;
}

.issue-annotation {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}

.issue-annotation .label {
  color: #6b7280;
}

.issue-annotation .value {
  color: #d1d5db;
  font-weight: 500;
}
</style>
