import { registerModule } from "@/core/module-registry";
import { cardsModule } from "./module";

registerModule(cardsModule);

export { cardsModule };
export { CardsScreen, type CardsViewState } from "./ui/cards-screen";
export { CardDetail } from "./ui/card-detail";
