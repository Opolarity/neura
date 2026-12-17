import { Card, CardContent } from "@/components/ui/card";
import { SkeletonBlock } from "@/shared/components/page-skeleton";
import { ChannelIcon } from "../ChannelIcon";
import { CHANNELS, CHANNEL_LABEL } from "../../utils/channels";

/** Un renglón con interruptor: el ícono, el nombre y su ayuda, y el switch. */
const SwitchRowSkeleton = () => (
  <div className="flex items-start justify-between gap-3 rounded-md border px-3 py-2">
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="h-3 w-full" />
    </div>
    <SkeletonBlock className="h-6 w-11 shrink-0 rounded-full" />
  </div>
);

/**
 * Lo que se ve mientras llegan los canales de mensajería: la Card de lo que
 * entiende el bot y una Card por red, con su nombre real (las redes son fijas)
 * y lo que depende de los datos en gris. El título lo pinta la página.
 */
export default function MessagingChannelsSkeleton() {
  return (
    <>
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="space-y-1.5">
            <p className="font-semibold">Qué entiende el bot</p>
            <SkeletonBlock className="h-4 w-full max-w-xl" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
            <SwitchRowSkeleton />
            <SwitchRowSkeleton />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {CHANNELS.map((network) => (
          <Card key={network} aria-busy="true">
            <CardContent className="flex h-full flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <ChannelIcon channel={network} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{CHANNEL_LABEL[network]}</p>
                  <SkeletonBlock className="mt-0.5 h-5 w-20 rounded-full" />
                </div>
              </div>
              <div className="space-y-1.5" aria-hidden="true">
                <SkeletonBlock className="h-3.5 w-full" />
                <SkeletonBlock className="h-3.5 w-3/4" />
              </div>
              <div aria-hidden="true">
                <SwitchRowSkeleton />
              </div>
              <div className="flex flex-col gap-1.5 rounded-md bg-muted px-3 py-2" aria-hidden="true">
                <SkeletonBlock className="h-3 w-40" />
                <SkeletonBlock className="h-8 w-full" />
                <SkeletonBlock className="h-3 w-full" />
              </div>
              <div className="mt-auto flex flex-col gap-1.5" aria-hidden="true">
                <SkeletonBlock className="h-10 w-full" />
                <SkeletonBlock className="h-3 w-full" />
                <SkeletonBlock className="h-3 w-2/3" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
