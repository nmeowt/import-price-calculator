import * as React from "react";
import { AppliedRateInput } from "import-price-calculator";

export const CNY = () => {
  const [v, setV] = React.useState("3.650,500000");
  return <AppliedRateInput currency="CNY" label="Tỷ giá áp dụng" value={v} onChange={setV} />;
};

export const USD = () => {
  const [v, setV] = React.useState("25.400");
  return <AppliedRateInput currency="USD" label="Tỷ giá thủ công" value={v} onChange={setV} />;
};

export const WithError = () => {
  const [v, setV] = React.useState("");
  return <AppliedRateInput currency="CNY" label="Tỷ giá áp dụng" value={v} onChange={setV} error="Tỷ giá phải lớn hơn 0" />;
};
