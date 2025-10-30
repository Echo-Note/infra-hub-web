<script lang="ts" setup>
import { ref } from "vue";
import { useHost } from "./utils/hook";

defineOptions({
  name: "VirtCenterHost"
});

const tableRef = ref();

const {
  api,
  auth,
  listColumnsFormat,
  addOrEditOptions,
  operationButtonsProps,
  tableBarButtonsProps
} = useHost(tableRef);
</script>

<template>
  <RePlusPage
    ref="tableRef"
    :addOrEditOptions="addOrEditOptions"
    :api="api"
    :auth="auth"
    :listColumnsFormat="listColumnsFormat"
    :operationButtonsProps="operationButtonsProps"
    :tableBarButtonsProps="tableBarButtonsProps"
    locale-name="host"
  />
</template>
