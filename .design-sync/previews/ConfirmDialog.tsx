import * as React from "react";
import { ConfirmDialog } from "import-price-calculator";

export const Danger = () => (
  <ConfirmDialog
    open
    title="Xoá báo giá?"
    message="Bạn có chắc muốn xoá 3 sản phẩm đã chọn? Hành động này không thể hoàn tác."
    confirmLabel="Xoá"
    cancelLabel="Huỷ"
    tone="danger"
    onConfirm={() => {}}
    onCancel={() => {}}
  />
);

export const Primary = () => (
  <ConfirmDialog
    open
    title="Xuất Excel"
    message="Xuất 12 sản phẩm trong bảng báo giá ra file Excel?"
    confirmLabel="Xuất file"
    cancelLabel="Huỷ"
    tone="primary"
    onConfirm={() => {}}
    onCancel={() => {}}
  />
);
