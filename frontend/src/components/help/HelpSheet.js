"use client";

import { ArrowLeft, ArrowRight, FolderOpen, ShoppingBag, ShoppingBasket, Star, Tags, Users } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { t } from "@/lib/i18n";

/**
 * Ajuda (botão "?" na página inicial): as dicas principais para usar a app.
 * Ao mudar um gesto ou uma funcionalidade, atualize também estas dicas.
 */
export default function HelpSheet({ open, onClose }) {
  const tips = [
    {
      title: "Deslizar um item",
      icon: (
        <span className="flex items-center">
          <ArrowLeft className="h-3.5 w-3.5" />
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      ),
      text: (
        <>
          {t("Para a direita: apaga (pode desfazer no aviso).")}
          <br />
          {t("Para a esquerda: põe no carrinho — ou tira, se já lá estiver.")}
        </>
      ),
    },
    {
      title: "Prioritários",
      icon: <Star className="h-4 w-4 fill-current" />,
      text: t(
        "Toque no círculo de um item para o marcar como essencial: fica no topo da secção. Toque outra vez para tirar.",
      ),
    },
    {
      title: "Listas e mercados",
      icon: <ShoppingBasket className="h-4 w-4" />,
      text: t(
        "Cada lista pode ser de um mercado ou 'Sem preferência'. Os itens sem preferência aparecem destacados nas listas dos mercados: deslize-os para a esquerda para os comprar aí.",
      ),
    },
    {
      title: "Finalizar a compra",
      icon: <ShoppingBag className="h-4 w-4" />,
      text: t(
        "Com os itens no carrinho, toque em 'Finalizar': a compra fica nos Gastos e os preços ficam guardados para a próxima vez.",
      ),
    },
    {
      title: "Preços",
      icon: <Tags className="h-4 w-4" />,
      text: t(
        "Toque num item para anotar o preço. Sem preço, a app mostra uma estimativa (~): o último preço, o preço estimado do mercado ou o preço médio nos supermercados.",
      ),
    },
    {
      title: "Grupos",
      icon: <FolderOpen className="h-4 w-4" />,
      text: "Separe as listas em grupos (ex.: Casa, Viagem). Cada grupo tem as suas listas e itens.",
    },
    {
      title: "Família",
      icon: <Users className="h-4 w-4" />,
      text: t(
        "Partilhe o código da família para fazerem as listas juntos. Na Família também escolhe o idioma e o tema.",
      ),
    },
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title="Dicas">
      <ul className="space-y-3 pb-2">
        {tips.map((tip) => (
          <li key={tip.title} className="flex gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle text-fg-2">
              {tip.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-strong text-fg">{tip.title}</span>
              <span className="block text-sm text-fg-2">{tip.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
