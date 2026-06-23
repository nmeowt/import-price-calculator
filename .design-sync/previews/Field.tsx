import * as React from "react";
import { Field } from "import-price-calculator";

export const Default = () => {
  const [v, setV] = React.useState("1.000.000");
  return <Field id="generic" label="Giá trị" value={v} onChange={setV} suffix="VND" helper="Trường nhập số dùng chung (DecimalInput)" />;
};

export const WithError = () => {
  const [v, setV] = React.useState("");
  return <Field id="generic-err" label="Giá trị" value={v} onChange={setV} suffix="VND" error="Bắt buộc nhập" />;
};
