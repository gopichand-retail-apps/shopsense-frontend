import envelope from "../../public/shopsense-ai-model.json";
import { publicModelSchema } from "./model";

export const bundledModel = publicModelSchema.parse(envelope);
