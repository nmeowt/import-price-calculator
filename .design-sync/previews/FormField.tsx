import * as React from "react";
import { FormField } from "import-price-calculator";

export const WithHelper = () => (
  <FormField id="sku" label="SKU / Mã sản phẩm" helper="Dùng để tra cứu nhanh trong bảng báo giá">
    <input className="plain-input" defaultValue="RAINY-75" />
  </FormField>
);

export const WithError = () => (
  <FormField id="price" label="Giá gốc" error="Vui lòng nhập số tiền hợp lệ">
    <input className="plain-input" defaultValue="" />
  </FormField>
);

export const Plain = () => (
  <FormField id="supplier" label="Nhà cung cấp">
    <input className="plain-input" defaultValue="Taobao A" />
  </FormField>
);
