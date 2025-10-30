import type { Ref } from "vue";
import { getCurrentInstance, h, reactive, ref, shallowRef } from "vue";
import { hostApi, platformApi } from "@/api/virt_center";
import { getDefaultAuths, hasAuth } from "@/router/utils";
import { message } from "@/utils/message";
import type {
  OperationProps,
  PageTableColumn,
  RePlusPageProps
} from "@/components/RePlusPage";
import { ElMessageBox, ElProgress, ElTag } from "element-plus";

export function useHost(tableRef: Ref) {
  const api = reactive(hostApi);

  const auth = reactive({
    ...getDefaultAuths(getCurrentInstance()),
    operate: hasAuth("operate:Host"),
    sync: hasAuth("sync:Host")
  });

  const platformOptions = ref([]);

  // 加载平台选项
  const loadPlatformOptions = async () => {
    const res = await platformApi.list({
      page: 1,
      size: 1000,
      is_active: true
    });
    if (res.code === 1000) {
      platformOptions.value = res.data.results.map(item => ({
        label: item.name,
        value: item.id
      }));
    }
  };

  loadPlatformOptions();

  const addOrEditOptions = shallowRef<RePlusPageProps["addOrEditOptions"]>({
    props: {
      columns: {
        platform: ({ column }) => {
          column["valueType"] = "select";
          column["fieldProps"] = {
            options: platformOptions.value
          };
          return column;
        },
        status: ({ column }) => {
          column["hideInForm"] = true;
          return column;
        },
        power_state: ({ column }) => {
          column["hideInForm"] = true;
          return column;
        }
      }
    }
  });

  const listColumnsFormat = (columns: PageTableColumn[]) => {
    columns.forEach(column => {
      switch (column.prop) {
        case "status_display":
          column["cellRenderer"] = ({ row }) => {
            const statusMap = {
              0: "info",
              1: "success",
              2: "warning",
              3: "danger",
              4: "warning",
              5: "info"
            };
            return h(
              ElTag,
              {
                type: statusMap[row.status] || "info"
              },
              () => row.status_display
            );
          };
          break;
        case "power_state_display":
          column["cellRenderer"] = ({ row }) => {
            const typeMap = {
              poweredOn: "success",
              poweredOff: "info",
              standBy: "warning",
              unknown: "info"
            };
            return h(
              ElTag,
              {
                type: typeMap[row.power_state] || "info"
              },
              () => row.power_state_display
            );
          };
          break;
        case "in_maintenance":
          column["cellRenderer"] = ({ row }) => {
            return h(
              ElTag,
              {
                type: row.in_maintenance ? "warning" : "success"
              },
              () => (row.in_maintenance ? "维护中" : "正常")
            );
          };
          break;
        case "cpu_usage":
          column["cellRenderer"] = ({ row }) => {
            const value = row.cpu_usage || 0;
            let color = "#67C23A";
            if (value > 80) color = "#F56C6C";
            else if (value > 60) color = "#E6A23C";
            return h(ElProgress, {
              percentage: value,
              color: color,
              textInside: true,
              strokeWidth: 20
            });
          };
          break;
        case "memory_usage":
          column["cellRenderer"] = ({ row }) => {
            const value = row.memory_usage || 0;
            let color = "#67C23A";
            if (value > 80) color = "#F56C6C";
            else if (value > 60) color = "#E6A23C";
            return h(ElProgress, {
              percentage: value,
              color: color,
              textInside: true,
              strokeWidth: 20
            });
          };
          break;
        case "memory_total":
          column["cellRenderer"] = ({ row }) => {
            return `${(row.memory_total / 1024).toFixed(2)} GB`;
          };
          break;
        case "memory_used_mb":
          column["cellRenderer"] = ({ row }) => {
            return `${(row.memory_used_mb / 1024).toFixed(2)} GB`;
          };
          break;
        case "memory_available_mb":
          column["cellRenderer"] = ({ row }) => {
            return `${(row.memory_available_mb / 1024).toFixed(2)} GB`;
          };
          break;
      }
    });
    return columns;
  };

  // 主机操作
  const operateHost = async (row: any, operation: string) => {
    const operationNames = {
      enter_maintenance: "进入维护模式",
      exit_maintenance: "退出维护模式",
      reboot: "重启主机",
      shutdown: "关闭主机"
    };

    try {
      await ElMessageBox.confirm(
        `确定要${operationNames[operation]}主机 "${row.name}" 吗？`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning"
        }
      );

      const res = await hostApi.operate(row.id, { operation });
      if (res.code === 1000) {
        message("操作成功", { type: "success" });
        tableRef.value?.handleGetData();
      } else {
        message("操作失败", { type: "error" });
      }
    } catch (err) {
      console.log(err);
    }
  };

  // 同步主机
  const syncHost = async (row: any) => {
    try {
      const res = await hostApi.sync(row.id);
      if (res.code === 1000) {
        message("同步任务已启动", { type: "success" });
      } else {
        message("同步失败", { type: "error" });
      }
    } catch {
      message("同步失败", { type: "error" });
    }
  };

  const operationButtonsProps = shallowRef<OperationProps>({
    width: 280,
    buttons: [
      { code: "edit", show: auth.update },
      { code: "detail", show: auth.retrieve },
      {
        code: "enter_maintenance",
        text: "进入维护",
        props: ({ row }) => ({
          type: "warning",
          size: "small",
          disabled: row.in_maintenance
        }),
        onClick: ({ row }) => operateHost(row, "enter_maintenance"),
        show: auth.operate
      },
      {
        code: "exit_maintenance",
        text: "退出维护",
        props: ({ row }) => ({
          type: "success",
          size: "small",
          disabled: !row.in_maintenance
        }),
        onClick: ({ row }) => operateHost(row, "exit_maintenance"),
        show: auth.operate
      },
      {
        code: "sync",
        text: "同步",
        props: {
          type: "primary",
          size: "small"
        },
        onClick: ({ row }) => syncHost(row),
        show: auth.sync
      },
      { code: "delete", show: auth.destroy }
    ]
  });

  const tableBarButtonsProps = shallowRef<OperationProps>({
    buttons: [
      { code: "add", show: auth.create },
      { code: "delete", show: auth.batchDestroy }
    ]
  });

  return {
    api,
    auth,
    listColumnsFormat,
    addOrEditOptions,
    operationButtonsProps,
    tableBarButtonsProps
  };
}
