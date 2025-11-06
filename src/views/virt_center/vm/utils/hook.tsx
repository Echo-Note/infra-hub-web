import type { Ref } from "vue";
import { getCurrentInstance, h, reactive, ref, shallowRef } from "vue";
import { hostApi, platformApi, vmApi } from "@/api/virt_center";
import { getDefaultAuths } from "@/router/utils";
import { message } from "@/utils/message";
import type {
  OperationProps,
  PageTableColumn,
  RePlusPageProps
} from "@/components/RePlusPage";
import { ElMessageBox, ElTag } from "element-plus";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import View from "~icons/ep/view";

export function useVirtualMachine(tableRef: Ref) {
  const api = reactive(vmApi);

  const auth = reactive({
    operate: false,
    sync: false,
    ...getDefaultAuths(getCurrentInstance(), ["operate", "sync"]),
    edit: false // 禁用编辑按钮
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
        case "pk":
        case "platform":
        case "host":
        case "status":
        case "status_display": // 隐藏运行状态，只保留电源状态
        case "power_state":
        case "os_type":
        case "uuid":
        case "tags":
        case "cpu_usage_percent":
        case "memory_usage_percent":
        case "network_usage_kbps":
        case "disk_usage_iops":
        case "created_time":
        case "updated_time":
          column.hide = true;
          break;
        case "name":
          column.minWidth = 160;
          break;
        case "platform_name":
          column.minWidth = 100;
          break;
        case "host_name":
          column.minWidth = 130;
          break;
        case "power_state_display":
          column.minWidth = 90;
          column["cellRenderer"] = ({ row }) => {
            const powerValue = row.power_state?.value ?? row.power_state;
            const typeMap = {
              poweredOn: "success",
              poweredOff: "info",
              suspended: "warning"
            };
            return h(
              ElTag,
              {
                type: typeMap[powerValue] || "info",
                effect: "plain"
              },
              () => row.power_state_display || row.power_state?.label || "-"
            );
          };
          break;
        case "os_type_display":
          column.minWidth = 120;
          break;
        case "is_template":
          column.minWidth = 80;
          column["cellRenderer"] = ({ row }) => {
            return h(
              ElTag,
              {
                type: row.is_template ? "primary" : "info",
                effect: "plain"
              },
              () => (row.is_template ? "是" : "否")
            );
          };
          break;
        case "cpu_num":
          column.minWidth = 80;
          column["cellRenderer"] = ({ row }) => {
            return `${row.cpu_num} vCPU`;
          };
          break;
        case "memory_mb":
          column.minWidth = 90;
          column["cellRenderer"] = ({ row }) => {
            return `${(row.memory_mb / 1024).toFixed(1)} GB`;
          };
          break;
        case "disk_total_gb":
          column.minWidth = 100;
          column["cellRenderer"] = ({ row }) => {
            return `${row.disk_total_gb?.toFixed(1) || 0} GB`;
          };
          break;
        case "ip_address":
          column.minWidth = 130;
          column["cellRenderer"] = ({ row }) => {
            return row.ip_address || "-";
          };
          break;
        case "is_active":
          column.minWidth = 80;
          column["cellRenderer"] = ({ row }) => {
            return h(
              ElTag,
              {
                type: row.is_active ? "success" : "info",
                effect: "plain"
              },
              () => (row.is_active ? "启用" : "禁用")
            );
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
      {
        code: "update",
        show: false
      },
      {
        text: "查看详情",
        code: "detail",
        props: {
          type: "primary",
          icon: useRenderIcon(View),
          link: true
        },
        onClick: ({ row }) => {
          tableRef.value.handleDetail(row);
        },
        show: true
      },
      {
        code: "power_on",
        text: "开机",
        props: ({ row }) => {
          const powerState = row?.power_state?.value ?? row?.power_state;
          return {
            type: "success",
            size: "small",
            disabled: powerState !== "poweredOff"
          };
        },
        onClick: ({ row }) => operateVM(row, "power_on"),
        show: true // 临时显示，后续需要配置权限 operateVm:VirtualMachine
      },
      {
        code: "power_off",
        text: "关机",
        props: ({ row }) => {
          const powerState = row?.power_state?.value ?? row?.power_state;
          return {
            type: "warning",
            size: "small",
            disabled: powerState !== "poweredOn"
          };
        },
        onClick: ({ row }) => operateVM(row, "power_off"),
        show: true // 临时显示，后续需要配置权限 operateVm:VirtualMachine
      },
      {
        code: "reboot",
        text: "重启",
        props: ({ row }) => {
          const powerState = row?.power_state?.value ?? row?.power_state;
          return {
            type: "warning",
            size: "small",
            disabled: powerState !== "poweredOn"
          };
        },
        onClick: ({ row }) => operateVM(row, "reboot"),
        show: true // 临时显示，后续需要配置权限 operateVm:VirtualMachine
      },
      {
        code: "sync",
        text: "同步",
        props: {
          type: "primary",
          size: "small"
        },
        onClick: ({ row }) => syncVM(row),
        show: true // 临时显示，后续需要配置权限 syncVm:VirtualMachine
      },
      { code: "delete" }
    ]
  });

  const tableBarButtonsProps = shallowRef<OperationProps>({
    buttons: [{ code: "add" }, { code: "delete" }]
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
