import * as React from "react";
import { MoneyInput } from "import-price-calculator";

export const Default = () => {
  const [v, setV] = React.useState("250.000");
  return <MoneyInput id="price" label="Giá gốc sản phẩm" value={v} onChange={setV} suffix="VND" />;
};

export const Decimal = () => {
  const [v, setV] = React.useState("12.500,50");
  return <MoneyInput id="amount" label="Số tiền (cho phép thập phân)" value={v} onChange={setV} allowDecimal suffix="VND" helper="Nhóm hàng nghìn tự động" />;
};

export const Empty = () => {
  const [v, setV] = React.useState("");
  return <MoneyInput id="other" label="Chi phí khác" value={v} onChange={setV} suffix="VND" helper="Để trống nếu không có" />;
};

export const WithError = () => {
  const [v, setV] = React.useState("0");
  return <MoneyInput id="fee" label="Phí dịch vụ" value={v} onChange={setV} suffix="VND" error="Số tiền phải lớn hơn 0" />;
};
