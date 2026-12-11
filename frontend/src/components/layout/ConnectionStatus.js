"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CloudOff, CloudUpload, LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { useSWRConfig } from "swr";
import { useToast } from "@/components/ui/Toast";
import { useConnection, usePendingChanges } from "@/hooks/useConnection";
import { plural } from "@/lib/format";
import { t } from "@/lib/i18n";
import { outbox } from "@/lib/outbox";

/** Dados que mudam com as alterações aos itens (atualizados quando a fila acaba de enviar). */
const ITEM_DATA = /^\/api\/(lists|items|prices|stats|trips)/;

/**
 * Aviso discreto no topo do ecrã sobre a ligação:
 *  - "Sem rede" (a app mostra a última versão guardada; as alterações ficam guardadas);
 *  - "A enviar N alterações…" quando a rede volta;
 *  - "A ligar ao servidor…" quando um pedido demora (ex.: o servidor grátis a acordar).
 * Também põe a fila de alterações (lib/outbox.js) a funcionar com o resto da app.
 */
export default function ConnectionStatus() {
  const { online, slow } = useConnection();
  const pending = usePendingChanges();
  const { mutate } = useSWRConfig();
  const toast = useToast();

  useEffect(() => {
    outbox.flush(); // alterações guardadas numa sessão anterior (ex.: a app fechou sem rede)
    const offDrained = outbox.onDrained(() => mutate((key) => typeof key === "string" && ITEM_DATA.test(key)));
    const offError = outbox.onError((error) => {
      toast(t("Uma alteração não foi aceite: {error}", { error: error.message }), "error");
      mutate((key) => typeof key === "string" && ITEM_DATA.test(key));
    });
    return () => {
      offDrained();
      offError();
    };
  }, [mutate, toast]);

  let message = null;
  let Icon = LoaderCircle;
  if (!online) {
    Icon = CloudOff;
    message = pending
      ? t("Sem rede · {changes}", { changes: plural(pending, t("alteração guardada"), t("alterações guardadas")) })
      : t("Sem rede · a mostrar a última versão guardada");
  } else if (pending) {
    Icon = CloudUpload;
    message = t("A enviar {changes}…", { changes: plural(pending, "alteração", "alterações") });
  } else if (slow) {
    message = t("A ligar ao servidor…");
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-50 flex justify-center px-4">
      <AnimatePresence>
        {message && (
          <motion.p
            key={online ? "online" : "offline"}
            role="status"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex items-center gap-2 rounded-full bg-primary px-3.5 py-1.5 text-xs font-strong text-on-primary shadow-lift"
          >
            <Icon className={`h-3.5 w-3.5 ${Icon === LoaderCircle ? "animate-spin" : ""}`} aria-hidden />
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
