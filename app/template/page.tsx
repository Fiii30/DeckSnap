import type { Metadata } from "next";
import TemplatePage from "@/components/Template/TamplatePage";

export const metadata: Metadata = {
  title: "Pilih Template",
};

export default function TemplateRoute() {
  return <TemplatePage />;
}