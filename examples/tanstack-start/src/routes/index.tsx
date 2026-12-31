import { createFileRoute } from "@tanstack/react-router";
import { PreferenceCard } from "../PreferenceCard";
export const Route = createFileRoute("/")({ component: () => <PreferenceCard title="Hello" /> });
