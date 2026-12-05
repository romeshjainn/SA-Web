import { registerModule } from "@/core/module-registry";
import { documentsModule } from "./module";

registerModule(documentsModule);

export { documentsModule };
export { DocumentsScreen, type DocumentsViewState } from "./ui/DocumentsScreen";
export { DocumentPage } from "./ui/DocumentPage";
