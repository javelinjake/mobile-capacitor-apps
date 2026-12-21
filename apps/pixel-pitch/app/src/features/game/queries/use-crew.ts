import type { CrewStatus } from '@ld/pixel-pitch-core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { crewApi } from '../api/crew-api'

export const crewKeys = {
  all: () => ['crew'] as const,
  status: () => ['crew', 'status'] as const,
  find: (query: string) => ['crew', 'find', query] as const,
  preview: (code: string) => ['crew', 'preview', code] as const,
  super: () => ['crew', 'super'] as const,
  clash: () => ['crew', 'clash'] as const,
}

/** The player's crew status. Cached, so the screen shows the last one at once (and offline) while a fresh one loads. */
export function useCrewStatus() {
  return useQuery({ queryKey: crewKeys.status(), queryFn: crewApi.status, staleTime: 30_000 })
}

/** Crews to join, best first. Only asked for while the player has no crew. */
export function useCrewFinder(query: string, enabled: boolean) {
  return useQuery({ queryKey: crewKeys.find(query), queryFn: () => crewApi.find(query), enabled, staleTime: 30_000 })
}

/** The crew an invite code opens. */
export function useCrewPreview(code: string) {
  return useQuery({ queryKey: crewKeys.preview(code), queryFn: () => crewApi.preview(code), retry: false, staleTime: 60_000 })
}

/** Runs one crew action. The answer is the whole crew status, so it replaces the cached one; the finder refreshes. */
export function useCrewAction<Input, Answer extends CrewStatus = CrewStatus>(run: (input: Input) => Promise<Answer>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: (status) => {
      client.setQueryData(crewKeys.status(), status)
      void client.invalidateQueries({ queryKey: ['crew', 'find'] })
    },
  })
}

/** The Super Computer: this week and last. Only asked for by members of a crew. */
export function useCrewSuper(enabled: boolean) {
  return useQuery({ queryKey: crewKeys.super(), queryFn: crewApi.superView, enabled, staleTime: 30_000 })
}

/** The Crew Clash: this week and last. Only asked for by members of a crew. */
export function useCrewClash(enabled: boolean) {
  return useQuery({ queryKey: crewKeys.clash(), queryFn: crewApi.clashView, enabled, staleTime: 30_000 })
}

/**
 * What is waiting in the crew games: a Clash chest or a Super Computer chest to open, this week's or last. For the
 * dots on the crew's tabs and the Leagues tab; asked for only by members of a crew.
 */
export function useCrewWaiting(enabled: boolean) {
  const clash = useCrewClash(enabled)
  const superView = useCrewSuper(enabled)
  const clashChest = [clash.data?.current, clash.data?.previous].some(week => week?.claim === 'ready')
  const superChest = [superView.data?.current, superView.data?.previous].some(week => week?.claim === 'ready')
  return { clash: clashChest, super: superChest, any: clashChest || superChest }
}
