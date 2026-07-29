/**
 * Lightweight PostgREST Client Adapter for Gia Phả OS
 * Native fetch calls to PostgREST
 */

const API_BASE = "/api";

export interface PostgrestResponse<T = any> {
  data: T | null;
  error: Error | null;
  count?: number | null;
}

class PostgrestBuilder<T = any> {
  private tableName: string;
  private method: "GET" | "POST" | "PATCH" | "DELETE" = "GET";
  private queryParams: string[] = [];
  private headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  private bodyData: any = null;
  private isSingle = false;
  private isMaybeSingle = false;
  private wantCount = false;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(columns: string = "*", options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }) {
    if (options?.head) {
      this.method = "GET";
    }
    if (columns && columns !== "*") {
      this.queryParams.push(`select=${encodeURIComponent(columns)}`);
    } else {
      this.queryParams.push(`select=*`);
    }

    if (options?.count) {
      this.wantCount = true;
      this.headers["Prefer"] = `count=${options.count}`;
    }
    return this;
  }

  insert(data: any | any[]) {
    this.method = "POST";
    this.bodyData = data;
    this.headers["Prefer"] = "return=representation";
    return this;
  }

  upsert(data: any | any[], options?: { onConflict?: string }) {
    this.method = "POST";
    this.bodyData = data;
    let prefer = "return=representation,resolution=merge-duplicates";
    if (options?.onConflict) {
      this.queryParams.push(`on_conflict=${options.onConflict}`);
    }
    this.headers["Prefer"] = prefer;
    return this;
  }

  update(data: any) {
    this.method = "PATCH";
    this.bodyData = data;
    this.headers["Prefer"] = "return=representation";
    return this;
  }

  delete() {
    this.method = "DELETE";
    this.headers["Prefer"] = "return=representation";
    return this;
  }

  eq(column: string, value: any) {
    if (value === null || value === undefined) {
      this.queryParams.push(`${column}=is.null`);
    } else {
      this.queryParams.push(`${column}=eq.${encodeURIComponent(String(value))}`);
    }
    return this;
  }

  neq(column: string, value: any) {
    if (value === null || value === undefined) {
      this.queryParams.push(`${column}=not.is.null`);
    } else {
      this.queryParams.push(`${column}=neq.${encodeURIComponent(String(value))}`);
    }
    return this;
  }

  gt(column: string, value: any) {
    this.queryParams.push(`${column}=gt.${encodeURIComponent(String(value))}`);
    return this;
  }

  gte(column: string, value: any) {
    this.queryParams.push(`${column}=gte.${encodeURIComponent(String(value))}`);
    return this;
  }

  lt(column: string, value: any) {
    this.queryParams.push(`${column}=lt.${encodeURIComponent(String(value))}`);
    return this;
  }

  lte(column: string, value: any) {
    this.queryParams.push(`${column}=lte.${encodeURIComponent(String(value))}`);
    return this;
  }

  ilike(column: string, value: string) {
    this.queryParams.push(`${column}=ilike.${encodeURIComponent(value)}`);
    return this;
  }

  in(column: string, values: any[]) {
    if (!values || values.length === 0) {
      this.queryParams.push(`${column}=in.()`);
    } else {
      const formatted = values.map((v) => (typeof v === "string" ? `"${v}"` : String(v))).join(",");
      this.queryParams.push(`${column}=in.(${formatted})`);
    }
    return this;
  }

  is(column: string, value: any) {
    if (value === null) {
      this.queryParams.push(`${column}=is.null`);
    } else {
      this.queryParams.push(`${column}=is.${encodeURIComponent(String(value))}`);
    }
    return this;
  }

  or(filters: string) {
    this.queryParams.push(`or=(${filters})`);
    return this;
  }

  order(column: string, opts: { ascending?: boolean; nullsFirst?: boolean } = {}) {
    const asc = opts.ascending ?? true;
    const direction = asc ? "asc" : "desc";
    const nulls = opts.nullsFirst !== undefined ? (opts.nullsFirst ? ".nullsfirst" : ".nullslast") : "";
    this.queryParams.push(`order=${column}.${direction}${nulls}`);
    return this;
  }

  limit(count: number) {
    this.queryParams.push(`limit=${count}`);
    return this;
  }

  range(from: number, to: number) {
    const limit = to - from + 1;
    this.queryParams.push(`limit=${limit}`);
    this.queryParams.push(`offset=${from}`);
    return this;
  }

  single() {
    this.isSingle = true;
    this.headers["Accept"] = "application/vnd.pgrst.object+json";
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  async then(
    resolve: (res: PostgrestResponse<T>) => any,
    reject?: (err: any) => any
  ): Promise<any> {
    try {
      const res = await this.execute();
      return resolve(res);
    } catch (err) {
      if (reject) return reject(err);
      return resolve({ data: null, error: err as Error });
    }
  }

  private async execute(): Promise<PostgrestResponse<T>> {
    const queryString = this.queryParams.length > 0 ? `?${this.queryParams.join("&")}` : "";
    const url = `${API_BASE}/${this.tableName}${queryString}`;

    const fetchOpts: RequestInit = {
      method: this.method,
      headers: { ...this.headers },
    };

    if (this.bodyData !== null) {
      fetchOpts.body = JSON.stringify(this.bodyData);
    }

    const response = await fetch(url, fetchOpts);

    let count: number | null = null;
    if (this.wantCount) {
      const contentRange = response.headers.get("Content-Range");
      if (contentRange) {
        const parts = contentRange.split("/");
        if (parts[1]) {
          count = parseInt(parts[1], 10);
          if (isNaN(count)) count = null;
        }
      }
    }

    if (!response.ok) {
      const errText = await response.text();
      let message = errText;
      try {
        const parsed = JSON.parse(errText);
        message = parsed.message || parsed.hint || errText;
      } catch {
        // ignore json parse error
      }
      return { data: null, error: new Error(message || `PostgREST error: ${response.status}`), count };
    }

    if (response.status === 204) {
      return { data: (this.isSingle ? null : []) as any, error: null, count };
    }

    let result: any = null;
    const text = await response.text();
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        result = text;
      }
    }

    if (this.isMaybeSingle && Array.isArray(result)) {
      result = result.length > 0 ? result[0] : null;
    }

    return { data: result, error: null, count };
  }
}

export const createPostgrestClient = () => {
  return {
    from: <T = any>(tableName: string) => new PostgrestBuilder<T>(tableName),
    rpc: async <T = any>(functionName: string, params: object = {}): Promise<PostgrestResponse<T>> => {
      try {
        const url = `${API_BASE}/rpc/${functionName}`;
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(params),
        });

        if (!res.ok) {
          const errText = await res.text();
          return { data: null, error: new Error(errText || `RPC Error ${res.status}`) };
        }

        const text = await res.text();
        const data = text ? JSON.parse(text) : null;
        return { data, error: null };
      } catch (err) {
        return { data: null, error: err as Error };
      }
    },
    auth: {
      getUser: async () => ({
        data: { user: { id: "default-admin", email: "admin@local" } },
        error: null,
      }),
      getSession: async () => ({
        data: { session: { user: { id: "default-admin", email: "admin@local" } } },
        error: null,
      }),
      signInWithPassword: async () => ({
        data: { user: { id: "default-admin", email: "admin@local" }, session: {} },
        error: null,
      }),
      signUp: async () => ({
        data: { user: { id: "default-admin", email: "admin@local" }, session: {} },
        error: null,
      }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: (callback: any) => {
        callback("SIGNED_IN", { user: { id: "default-admin", email: "admin@local" } });
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  };
};

export const postgrestClient = createPostgrestClient();
