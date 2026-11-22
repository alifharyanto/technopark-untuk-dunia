import Link from "next/link"
import type { VariantProps } from "class-variance-authority"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

type ButtonLinkProps = React.ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>

function ButtonLink({ className, variant, size, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { ButtonLink }
