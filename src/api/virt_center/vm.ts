import { BaseApi } from "@/api/base";
import type { BaseResult } from "@/api/types";

class VirtualMachineApi extends BaseApi {
  /**
   * 执行虚拟机操作（开机、关机、重启等）
   */
  operate = (pk: number | string, data?: object) => {
    return this.request<BaseResult>(
      "post",
      {},
      data,
      `${this.baseApi}/${pk}/operate`
    );
  };

  /**
   * 同步虚拟机数据
   */
  sync = (pk: number | string) => {
    return this.request<BaseResult>(
      "post",
      {},
      {},
      `${this.baseApi}/${pk}/sync`
    );
  };

  /**
   * 获取虚拟机统计数据
   */
  statistics = (params?: object) => {
    return this.request<BaseResult>(
      "get",
      params,
      {},
      `${this.baseApi}/statistics`
    );
  };
}

export const vmApi = new VirtualMachineApi("/api/virt_center/vms");
