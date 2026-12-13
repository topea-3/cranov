export type MaterialLink = {
  paragraphId: string;
  materialId: string;
};

export type MaterialLinks = {
  links: MaterialLink[];
};

export function emptyLinks(): MaterialLinks {
  return { links: [] };
}

export function parseLinks(text: string): MaterialLinks {
  if (text.trim() === "") {
    return emptyLinks();
  }
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) {
      return emptyLinks();
    }
    const record = value as { links?: unknown };
    if (!Array.isArray(record.links)) {
      return emptyLinks();
    }
    return {
      links: record.links.flatMap(readLink),
    };
  } catch {
    return emptyLinks();
  }
}

export function addLink(
  links: MaterialLinks,
  paragraphId: string,
  materialId: string,
): MaterialLinks {
  if (
    links.links.some(
      (link) =>
        link.paragraphId === paragraphId && link.materialId === materialId,
    )
  ) {
    return links;
  }
  return {
    links: [...links.links, { paragraphId, materialId }],
  };
}

export function removeLink(
  links: MaterialLinks,
  paragraphId: string,
  materialId: string,
): MaterialLinks {
  return {
    links: links.links.filter(
      (link) =>
        !(link.paragraphId === paragraphId && link.materialId === materialId),
    ),
  };
}

function readLink(value: unknown): MaterialLink[] {
  if (typeof value !== "object" || value === null) {
    return [];
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.paragraphId !== "string" ||
    typeof record.materialId !== "string" ||
    record.paragraphId === "" ||
    record.materialId === ""
  ) {
    return [];
  }
  return [
    {
      paragraphId: record.paragraphId,
      materialId: record.materialId,
    },
  ];
}
