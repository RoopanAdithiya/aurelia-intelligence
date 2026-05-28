import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  documentsApi,
  extractionsApi,
  searchApi,
  chatApi,
  exportApi,
  auditApi,
  downloadBlob,
} from "../lib/api";

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const queryKeys = {
  documents: {
    all: ["documents"],
    list: (params) => ["documents", "list", params],
    detail: (id) => ["documents", id],
    status: (id) => ["documents", id, "status"],
    extractions: (id) => ["documents", id, "extractions"],
  },
  search: {
    semantic: (query) => ["search", "semantic", query],
  },
  chat: {
    sessions: (documentId) => ["chat", documentId, "sessions"],
    session: (sessionId) => ["chat", "session", sessionId],
  },
  audit: {
    logs: (params) => ["audit", "logs", params],
  },
};

// ─── Documents ────────────────────────────────────────────────────────────────

export function useDocuments(params) {
  return useQuery({
    queryKey: queryKeys.documents.list(params),
    queryFn: () => documentsApi.list(params),
  });
}

export function useDocument(id) {
  return useQuery({
    queryKey: ["document", id],
    queryFn: () => documentsApi.getById(id),
    enabled: !!id,
  });
}

export function useDocumentStatus(id, options = {}) {
  return useQuery({
    queryKey: queryKeys.documents.status(id),
    queryFn: () => documentsApi.processingStatus(id),
    enabled: !!id,
    refetchInterval: (data) => {
      const status = data?.status;
      if (status === "processing" || status === "uploaded") return 3000;
      return false;
    },
    ...options,
  });
}

export function useDocumentContent(id) {
  return useQuery({
    queryKey: ["document-content", id],
    queryFn: () => documentsApi.getContent(id),
    enabled: !!id,
  });
}

export function useDocumentClassification(id) {
  return useQuery({
    queryKey: ["document-classification", id],
    queryFn: () => documentsApi.getClassification(id),
    enabled: !!id,
  });
}

export function useDocumentExtraction(id) {
  return useQuery({
    queryKey: ["document-extraction", id],
    queryFn: () => documentsApi.getExtraction(id),
    enabled: !!id,
  });
}

export function useDocumentChunks(id) {
  return useQuery({
    queryKey: ["document-chunks", id],
    queryFn: () => documentsApi.getChunks(id),
    enabled: !!id,
  });
}

export function useProcessingJobs(id) {
  return useQuery({
    queryKey: ["processing-jobs", id],
    queryFn: () => documentsApi.getJobs(id),
    enabled: !!id,
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ formData, onProgress }) =>
      documentsApi.upload(formData, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

// ─── Extractions ──────────────────────────────────────────────────────────────

export function useExtractions(documentId) {
  return useQuery({
    queryKey: queryKeys.documents.extractions(documentId),
    queryFn: () => extractionsApi.get(documentId),
    enabled: !!documentId,
  });
}

// ─── Search ───────────────────────────────────────────────────────────────────

export function useSemanticSearch() {
  return useMutation({
    mutationFn: (data) => searchApi.semantic(data),
  });
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export function useChatSessions(documentId) {
  return useQuery({
    queryKey: queryKeys.chat.sessions(documentId),
    queryFn: () => chatApi.listSessions(documentId),
    enabled: !!documentId,
  });
}

export function useChatSession(sessionId) {
  return useQuery({
    queryKey: queryKeys.chat.session(sessionId),
    queryFn: () => chatApi.getSession(sessionId),
    enabled: !!sessionId,
  });
}

export function useAskQuestion(documentId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => chatApi.ask(documentId, data),
    onSuccess: (data) => {
      if (data.session_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.chat.session(data.session_id),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.chat.sessions(documentId),
        });
      }
    },
  });
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function useExport(documentId) {
  const exportJson = useMutation({
    mutationFn: () =>
      exportApi.json(documentId).then((blob) => {
        downloadBlob(blob, `document-${documentId}.json`);
      }),
  });

  const exportCsv = useMutation({
    mutationFn: () =>
      exportApi.csv(documentId).then((blob) => {
        downloadBlob(blob, `document-${documentId}.csv`);
      }),
  });

  const exportXlsx = useMutation({
    mutationFn: () =>
      exportApi.xlsx(documentId).then((blob) => {
        downloadBlob(blob, `document-${documentId}.xlsx`);
      }),
  });

  return { exportJson, exportCsv, exportXlsx };
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export function useAuditLogs(params) {
  return useQuery({
    queryKey: queryKeys.audit.logs(params),
    queryFn: () => auditApi.list(params),
  });
}