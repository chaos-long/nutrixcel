import type { Metadata } from "next";
import { PrivacyDemo } from "./PrivacyDemo";

export const metadata: Metadata = {
  title: "Interactive privacy demo",
  description: "Check a Vietnamese recipe against a fictional profile and inspect the grocery list that leaves the app.",
};

export default function DemoPage() {
  return <PrivacyDemo />;
}
