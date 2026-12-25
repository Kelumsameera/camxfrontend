import type { CategoryNode } from "./shop";

export type CategoryOption = { _id: string; name: string; slug: string; label: string; isActive: boolean };

// Every category in display order, indented by depth; `skip` leaves out one branch.
export function flattenCategories(nodes: CategoryNode[], skip?: string, depth = 0): CategoryOption[] {
  return nodes.filter((node) => node._id !== skip).flatMap((node) => [{ _id: node._id, name: node.name, slug: node.slug, label: `${"— ".repeat(depth)}${node.name}`, isActive: node.isActive !== false }, ...flattenCategories(node.children, skip, depth + 1)]);
}
