import * as React from "react";
import { DecimalInput } from "import-price-calculator";

export const Weight = () => {
  const [v, setV] = React.useState("1,250000");
  return <DecimalInput id="weight" label="Khối lượng" value={v} onChange={setV} kind="weight" suffix="kg" />;
};

export const ExchangeRate = () => {
  const [v, setV] = React.useState("3.650,500000");
  return <DecimalInput id="rate" label="Tỷ giá áp dụng" value={v} onChange={setV} kind="exchangeRate" suffix="VND" />;
};

export const WithError = () => {
  const [v, setV] = React.useState("");
  return <DecimalInput id="weight-err" label="Khối lượng" value={v} onChange={setV} kind="weight" suffix="kg" error="Khối lượng không hợp lệ" />;
};
