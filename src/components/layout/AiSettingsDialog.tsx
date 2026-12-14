"use client";

import * as React from "react";
import { KeyRound, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useHealthProfile } from "@/hooks/use-health-profile";
import { CURATED_DEMO_COUNT } from "@/lib/ai/demo-recipes";
import { getAiStatusClient } from "@/lib/client-api";
import type { AiProviderId, ServerAiStatus } from "@/lib/ai/providers";

const PROVIDER_OPTIONS: Array<{
  id: AiProviderId;
  label: string;
  defaultModel: string;
  hint: string;
}> = [
  {
    id: "gemini",
    label: "Google Gemini",
    defaultModel: "gemini-3.5-flash-lite",
    hint: "Miễn phí Free Tier tại aistudio.google.com/apikey",
  },
  {
    id: "openai",
    label: "OpenAI",
    defaultModel: "gpt-4o-mini",
    hint: "Nhanh, chuẩn JSON từ platform.openai.com",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    defaultModel: "google/gemini-2.5-flash",
    hint: "Dùng 1 key cho nhiều model tại openrouter.ai",
  },
];

export function AiSettingsDialog({ trigger }: { trigger?: React.ReactNode }) {
  const { profile, updateCustomAi } = useHealthProfile();
  const [open, setOpen] = React.useState(false);
  const [serverStatus, setServerStatus] =
    React.useState<ServerAiStatus | null>(null);

  const [provider, setProvider] = React.useState<AiProviderId>(
    profile.customAi.provider
  );
  const [apiKey, setApiKey] = React.useState(profile.customAi.apiKey);
  const [model, setModel] = React.useState(profile.customAi.model);
  const [forceDemo, setForceDemo] = React.useState(profile.customAi.forceDemo);

  React.useEffect(() => {
    getAiStatusClient()
      .then((data) => setServerStatus(data))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!open) return;
    setProvider(profile.customAi.provider);
    setApiKey(profile.customAi.apiKey);
    setModel(profile.customAi.model);
    setForceDemo(profile.customAi.forceDemo);

    getAiStatusClient()
      .then((data) => setServerStatus(data))
      .catch(() => {});
  }, [open, profile.customAi]);

  const isLiveAiActive =
    !profile.customAi.forceDemo &&
    (Boolean(profile.customAi.apiKey.trim()) ||
      Boolean(serverStatus?.hasServerKey));

  const handleSave = () => {
    updateCustomAi({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim(),
      forceDemo,
    });
    toast.success("Đã lưu cấu hình AI.");
    setOpen(false);
  };

  const handleClearKey = () => {
    setApiKey("");
    setModel("");
    updateCustomAi({ apiKey: "", model: "", forceDemo: false });
    toast.info("Đã xóa API key cá nhân.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 rounded-full text-xs text-neutral-600"
          >
            <span
              className={`size-1.5 rounded-full ${
                isLiveAiActive ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <SlidersHorizontal className="size-3.5" />
            <span>{isLiveAiActive ? "Live AI" : "AI · Offline"}</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-neutral-900">
            Cấu hình nguồn AI tách nguyên liệu
          </DialogTitle>
          <DialogDescription>
            AI chỉ tách nguyên liệu và hướng dẫn nấu. Việc chặn/cảnh báo bệnh
            nền và tương tác thuốc luôn do Bộ luật Y khoa quyết định độc lập.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl bg-neutral-50 p-3.5 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-neutral-700">
              Trạng thái máy chủ (.env.local)
            </span>
            {serverStatus?.hasServerKey ? (
              <Badge variant="safe">
                Live AI ({serverStatus.configuredProvider.toUpperCase()})
              </Badge>
            ) : (
              <Badge variant="outline">Demo Offline</Badge>
            )}
          </div>
          {serverStatus && (
            <p className="text-neutral-500">
              Model:{" "}
              <span className="font-mono">{serverStatus.defaultModel}</span>
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-medium text-neutral-900">
              Chạy chế độ Demo Offline
            </p>
            <p className="text-xs text-neutral-500">
              Dùng kho {CURATED_DEMO_COUNT} món &amp; đồ uống chuẩn tức thì, không cần kết nối API AI.
            </p>
          </div>
          <Switch checked={forceDemo} onCheckedChange={setForceDemo} />
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <KeyRound className="size-3.5" />
              API Key cá nhân (tùy chọn)
            </div>
            {apiKey && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearKey}
                className="h-7 text-xs text-red-600"
              >
                <Trash2 className="size-3.5" />
                Xóa key
              </Button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PROVIDER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setProvider(opt.id)}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  provider === opt.id
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                <div className="font-semibold">{opt.label}</div>
                <div
                  className={`mt-0.5 text-[10px] truncate ${
                    provider === opt.id ? "text-neutral-300" : "text-neutral-400"
                  }`}
                >
                  {opt.defaultModel}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-700">
              API Key
            </label>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Dán key để tách nguyên liệu cho mọi món ăn bất kỳ..."
              autoComplete="off"
            />
            <p className="text-[11px] text-neutral-500">
              {PROVIDER_OPTIONS.find((p) => p.id === provider)?.hint}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-700">
              Model tùy chọn (để trống dùng mặc định)
            </label>
            <Input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                PROVIDER_OPTIONS.find((p) => p.id === provider)?.defaultModel
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Hủy
          </Button>
          <Button onClick={handleSave}>Lưu</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
