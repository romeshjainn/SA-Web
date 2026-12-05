import { registerModule } from "@/core/module-registry";
import { moneyModule } from "./module";

registerModule(moneyModule);

export { moneyModule };
export { MoneyScreen } from "./ui/MoneyScreen";
