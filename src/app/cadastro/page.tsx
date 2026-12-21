import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { UnifiedLoginOnboarding } from "@/components/UnifiedLoginOnboarding";

export default function CadastroPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Carregando cadastro...
        </div>
      }
    >
      <UnifiedLoginOnboarding />
    </Suspense>
  );
}
