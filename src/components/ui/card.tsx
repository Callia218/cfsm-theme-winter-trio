import * as React from "react"

import { cn } from "@/lib/utils"

// The shell only: Xuan-paper scroll framing with subtle corner ink marks.
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "ink-card flex rounded-lg border text-card-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Card }
