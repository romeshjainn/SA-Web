import { registerModule } from "@/core/module-registry";
import { notesModule } from "./module";

registerModule(notesModule);

export { notesModule };
export { NotesScreen, type NotesView, type NotesViewState } from "./ui/NotesScreen";
export { LinkedItems, type LinkedItemsProps } from "./ui/LinkedItems";
