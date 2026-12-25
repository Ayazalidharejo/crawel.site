"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { endpoints } from "@/lib/api";
import type { Website } from "@/lib/types";

const schema = z.object({
  name: z.string().max(255, "Name must be 255 characters or fewer."),
  description: z.string(),
  status: z.enum(["discovered", "crawling", "crawled", "analyzed", "inactive"]),
});

export function WebsiteProfileForm({ website }: { website: Website }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: website.name ?? "",
      description: website.description ?? "",
      status: website.status,
    },
  });

  useEffect(() => {
    reset({
      name: website.name ?? "",
      description: website.description ?? "",
      status: website.status,
    });
  }, [reset, website]);

  const update = useMutation({
    mutationFn: (values: z.infer<typeof schema>) =>
      endpoints.updateWebsite(website.id, {
        name: values.name.trim() || null,
        description: values.description.trim() || null,
        status: values.status,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", website.id] });
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      toast.success("Website details updated.");
    },
    onError: (error) => {
      setError("root.server", {
        message: error instanceof Error ? error.message : "Could not update website details.",
      });
    },
  });
  const remove = useMutation({
    mutationFn: () => endpoints.deleteWebsite(website.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      queryClient.removeQueries({ queryKey: ["website", website.id] });
      toast.success("Website deleted.");
      router.push("/websites");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete the website."),
  });

  return (
    <form
      className="card p-5"
      onSubmit={handleSubmit((values) => update.mutate(values))}
      noValidate
    >
      <h2 className="text-sm font-bold text-slate-800">Website profile</h2>
      <p className="mt-1 text-xs text-slate-500">Update the descriptive fields and operational status supported by the API.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Display name</span>
          <input className="input" placeholder={website.domain} {...register("name")} />
          {errors.name && <span className="mt-1 block text-xs text-rose-600">{errors.name.message}</span>}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
          <select className="input" {...register("status")}>
            <option value="discovered">Discovered</option>
            <option value="crawling">Crawling</option>
            <option value="crawled">Crawled</option>
            <option value="analyzed">Analyzed</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Description</span>
          <textarea className="input min-h-24 resize-y" placeholder="Optional notes about this website" {...register("description")} />
        </label>
      </div>
      {errors.root?.server && <p role="alert" className="mt-3 text-xs text-rose-600">{errors.root.server.message}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          className="button-quiet text-rose-600"
          onClick={() => {
            if (window.confirm(`Delete ${website.domain} and its associated records? This cannot be undone.`)) {
              remove.mutate();
            }
          }}
          disabled={remove.isPending}
          type="button"
        >
          {remove.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete website
        </button>
        <button className="button-primary" disabled={update.isPending} type="submit">
          {update.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save changes
        </button>
      </div>
    </form>
  );
}
