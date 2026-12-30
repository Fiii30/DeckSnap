import type { Metadata } from "next";
import TemplatePage from "@/components/Template/TemplatePage";

export const metadata: Metadata = {
  title: "Pilih Template",
};

export default function TemplateRoute() {
  return <TemplatePage />;
}