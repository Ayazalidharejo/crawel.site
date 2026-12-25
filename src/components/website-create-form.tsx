"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

const schema = z.object({
  url: z.string().trim().min(4, "Enter a website URL.").max(2048),
});

export function WebsiteCreateForm() {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const create = useMutation({
    mutationFn: ({ url }: z.infer<typeof schema>) => endpoints.createWebsite(url),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      reset();
      toast.success("Website saved.");
    },
    onError: (error) => {
      setError("root.server", {
        message: error instanceof Error ? error.message : "Could not save this website.",
      });
    },
  });

  return (
    <form
      className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
      onSubmit={handleSubmit((values) => create.mutate(values))}
      noValidate
    >
      <label className="min-w-0 flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Add a website</span>
        <input
          className="input"
          placeholder="https://example.com"
          type="url"
          {...register("url")}
        />
        {errors.url && <span className="mt-1 block text-xs text-rose-600">{errors.url.message}</span>}
        {errors.root?.server && <span role="alert" className="mt-1 block text-xs text-rose-600">{errors.root.server.message}</span>}
      </label>
      <button className="button-primary sm:mt-[22px]" disabled={create.isPending} type="submit">
        {create.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add website
      </button>
    </form>
  );
}
