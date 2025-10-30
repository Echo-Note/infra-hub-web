import type { Ref } from "vue";
import { getCurrentInstance, h, reactive, ref, shallowRef } from "vue";
import { hostApi, platformApi, vmApi } from "@/api/virt_center";
import { getDefaultAuths, hasAuth } from "@/router/utils";
import { message } from "@/utils/message";
import type {
  OperationProps,
  PageTableColumn,
  RePlusPageProps
} from "@/components/RePlusPage";
import { ElMessageBox, ElTag } from "element-plus";

export function useVirtualMachine(tableRef: Ref) {
  const api = reactive(vmApi);

  const auth = reactive({
    ...getDefaultAuths(getCurrentInstance()),
    operate: hasAuth("operate:VirtualMachine"),
    sync: hasAuth("sync:VirtualMachine")
  });

  const platformOptions = ref([]);
  const hostOptions = ref([]);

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

  // 加载主机选项
  const loadHostOptions = async () => {
    const res = await hostApi.list({ page: 1, size: 1000, is_active: true });
    if (res.code === 1000) {
      hostOptions.value = res.data.results.map(item => ({
        label: `${item.name} (${item.ip_address})`,
        value: item.id
      }));
    }
  };

  loadPlatformOptions();
  loadHostOptions();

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
        host: ({ column }) => {
          column["valueType"] = "select";
          column["fieldProps"] = {
            options: hostOptions.value
          };
          return column;
        },
        os_type: ({ column }) => {
          column["valueType"] = "select";
          return column;
        },
        power_state: ({ column }) => {
          column["hideInForm"] = true;
          return column;
        },
        status: ({ column }) => {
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
              3: "warning",
              4: "primary",
              5: "danger",
              6: "danger"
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
              suspended: "warning"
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
        case "is_template":
          column["cellRenderer"] = ({ row }) => {
            return h(
              ElTag,
              {
                type: row.is_template ? "primary" : "info"
              },
              () => (row.is_template ? "是" : "否")
            );
          };
          break;
        case "cpu_usage_percent":
          column["cellRenderer"] = ({ row }) => {
            return `${row.cpu_usage_percent?.toFixed(2) || 0}%`;
          };
          break;
        case "memory_usage_percent":
          column["cellRenderer"] = ({ row }) => {
            return `${row.memory_usage_percent?.toFixed(2) || 0}%`;
          };
          break;
        case "memory_mb":
          column["cellRenderer"] = ({ row }) => {
            return `${(row.memory_mb / 1024).toFixed(2)} GB`;
          };
          break;
      }
    });
    return columns;
  };

  // 虚拟机操作
  const operateVM = async (row: any, operation: string) => {
    const operationNames = {
      power_on: "开机",
      power_off: "关机",
      suspend: "挂起",
      reset: "重启",
      shutdown: "关闭客户机",
      reboot: "重启客户机"
    };

    try {
      await ElMessageBox.confirm(
        `确定要${operationNames[operation]}虚拟机 "${row.name}" 吗？`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning"
        }
      );

      const res = await vmApi.operate(row.id, { operation });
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

  // 同步虚拟机
  const syncVM = async (row: any) => {
    try {
      const res = await vmApi.sync(row.id);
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
        code: "power_on",
        text: "开机",
        props: ({ row }) => ({
          type: "success",
          size: "small",
          disabled: row.power_state !== "poweredOff"
        }),
        onClick: ({ row }) => operateVM(row, "power_on"),
        show: auth.operate
      },
      {
        code: "power_off",
        text: "关机",
        props: ({ row }) => ({
          type: "warning",
          size: "small",
          disabled: row.power_state !== "poweredOn"
        }),
        onClick: ({ row }) => operateVM(row, "power_off"),
        show: auth.operate
      },
      {
        code: "reboot",
        text: "重启",
        props: ({ row }) => ({
          type: "warning",
          size: "small",
          disabled: row.power_state !== "poweredOn"
        }),
        onClick: ({ row }) => operateVM(row, "reboot"),
        show: auth.operate
      },
      {
        code: "sync",
        text: "同步",
        props: {
          type: "primary",
          size: "small"
        },
        onClick: ({ row }) => syncVM(row),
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
