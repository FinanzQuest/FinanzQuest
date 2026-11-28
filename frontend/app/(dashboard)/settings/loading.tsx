import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-16 w-64" />
			<Skeleton className="h-56 w-full rounded-xl" />
		</div>
	)
}
