export const respond = {
  ok(res, data, meta) {
    const body = { success: true, data };
    if (meta !== undefined) body.meta = meta;
    return res.status(200).json(body);
  },

  created(res, data) {
    return res.status(201).json({ success: true, data });
  },
};
