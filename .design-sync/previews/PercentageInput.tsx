import * as React from "react";
import { PercentageInput } from "import-price-calculator";

export const Default = () => {
  const [v, setV] = React.useState("70");
  return <PercentageInput id="margin" label="Biên lợi nhuận mục tiêu" value={v} onChange={setV} suffix="%" helper="Phần trăm cộng thêm trên giá vốn" />;
};

export const WithError = () => {
  const [v, setV] = React.useState("150");
  return <PercentageInput id="margin-err" label="Biên lợi nhuận" value={v} onChange={setV} suffix="%" error="Giá trị phải từ 0 đến 100" />;
};
