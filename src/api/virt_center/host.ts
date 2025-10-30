import { BaseApi } from "@/api/base";
import type { BaseResult } from "@/api/types";

class HostApi extends BaseApi {
  /**
   * 执行主机操作（维护模式、重启等）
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
   * 同步主机数据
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
   * 获取主机统计数据
   */
  statistics = (params?: object) => {
    return this.request<BaseResult>(
      "get",
      params,
      {},
      `${this.baseApi}/statistics`
    );
  };

  /**
   * 获取主机上的虚拟机列表
   */
  listVms = (pk: number | string, params?: object) => {
    return this.request<BaseResult>(
      "get",
      params,
      {},
      `${this.baseApi}/${pk}/vms`
    );
  };
}

export const hostApi = new HostApi("/api/virt_center/hosts");
