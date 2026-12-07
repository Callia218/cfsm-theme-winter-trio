import * as React from "react"

import { cn } from "@/lib/utils"

// Crisp Xuan-paper tag badge with soft rectangular proportions.
function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-[5px] border border-border px-2 py-0.5 text-xs whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
        className
      )}
      {...props}
    />
  )
}

export { Badge }
