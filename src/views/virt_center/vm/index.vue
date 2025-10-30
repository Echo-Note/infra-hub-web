<script lang="ts" setup>
import { ref } from "vue";
import { useVirtualMachine } from "./utils/hook";

defineOptions({
  name: "VirtCenterVM"
});

const tableRef = ref();

const {
  api,
  auth,
  listColumnsFormat,
  addOrEditOptions,
  operationButtonsProps,
  tableBarButtonsProps
} = useVirtualMachine(tableRef);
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
    locale-name="virtualMachine"
  />
</template>
