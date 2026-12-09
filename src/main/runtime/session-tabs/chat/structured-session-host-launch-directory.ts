import { isFloatingWorkspaceSelector } from '../../../../shared/workspace/identity/floating-workspace-worktree'
import { folderIdOfSelector } from '../../../../shared/workspace/identity/workspace-scope'
import {
  isLocalBotHomeDirectory,
  lookupFolderWorkspace
} from '../../../workspaces/cleanup/chat-history/deleted-bot-home-paths'

/** Where a chat of a floating workspace or a local bot home starts; undefined for the others,
 *  whose directory follows their workspace. */
export async function structuredSessionHostLaunchDirectory(
  store: Parameters<typeof lookupFolderWorkspace>[0],
  worktree: string,
  floatingDirectory: () => Promise<string>
): Promise<string | undefined> {
  if (isFloatingWorkspaceSelector(worktree)) {
    return floatingDirectory()
  }
  const botFolderId = folderIdOfSelector(worktree)
  const botFolder = botFolderId ? lookupFolderWorkspace(store, botFolderId) : undefined
  const botHomeFolder = botFolder && !botFolder.connectionId ? botFolder.folderPath : undefined
  return isLocalBotHomeDirectory(botHomeFolder) ? botHomeFolder : undefined
}
