function memoryFirestore(initial = {}) {
  const records = new Map(Object.entries(initial));
  function ref(path) {
    return { path, id: path.split("/").at(-1),
      get: async () => snapshot(path), collection: (name) => collection(`${path}/${name}`),
      set: async (data, opts) => { records.set(path, opts?.merge ? { ...records.get(path), ...data } : data); },
      update: async (data) => { if (!records.has(path)) throw new Error("missing doc"); records.set(path, { ...records.get(path), ...data }); },
    };
  }
  function snapshot(path) { return { id: path.split("/").at(-1), ref: ref(path), exists: records.has(path), data: () => records.get(path) }; }
  function collection(name, conditions = [], cursor = "", count = Infinity) {
    const api = {
      doc: (id) => ref(`${name}/${id}`),
      where: (field, op, value) => collection(name, [...conditions, [field, op, value]], cursor, count),
      orderBy: () => api,
      startAfter: (doc) => collection(name, conditions, doc.id, count),
      limit: (size) => collection(name, conditions, cursor, size),
      get: async () => {
        const docs = [...records.keys()].filter((key) => key.startsWith(name + "/") && key.split("/").length === name.split("/").length + 1)
          .filter((key) => key.split("/").at(-1) > cursor)
          .filter((key) => conditions.every(([field, op, value]) => op === "==" ? records.get(key)[field] === value : false))
          .sort().slice(0, count).map(snapshot);
        return { docs, empty: docs.length === 0 };
      },
    };
    return api;
  }
  return { records, collection,
    recursiveDelete: async (doc) => { for (const key of records.keys()) if (key === doc.path || key.startsWith(doc.path + "/")) records.delete(key); },
    runTransaction: async (fn) => {
      const writes = [];
      const result = await fn({ get: async (doc) => snapshot(doc.path),
        create: (doc, data) => writes.push(() => { if (records.has(doc.path)) throw new Error("already exists"); records.set(doc.path, data); }),
        update: (doc, data) => writes.push(() => records.set(doc.path, { ...records.get(doc.path), ...data })),
      });
      writes.forEach((write) => write()); return result;
    },
  };
}
module.exports = { memoryFirestore };
