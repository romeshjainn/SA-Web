"use client";

import { createContext, use } from "react";
import { NO_PERSONAL_DETAILS, type PersonalDetails } from "@/lib/personal/details";

export const PersonalDetailsContext = createContext<PersonalDetails>(NO_PERSONAL_DETAILS);

export function usePersonalDetails() {
  return use(PersonalDetailsContext);
}
