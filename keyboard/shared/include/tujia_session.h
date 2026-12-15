#ifndef TUJIA_SESSION_H
#define TUJIA_SESSION_H
#include "tujia_core.h"

#ifdef __cplusplus
extern "C" {
#endif

/* Experimental build only. One session per editor, borrowing its dictionary.
   Inputs are NUL-terminated UTF-8. JSON and history are borrowed until the
   next call on the same session. Commit by index into the most recent query
   only. A new query, commit, reset or phrase edit invalidates the old menu. */
typedef struct TJISession TJISession;
TJISession *tji_session_open(const TJIWords *words, const char *ipa);
void tji_session_close(TJISession *session);
const char *tji_session_query(TJISession *session, const char *input, int32_t mode,
                              int32_t output, int32_t intent, uint32_t chinese_input,
                              int32_t handwritten, int32_t caret_utf16, int32_t dialects,
                              int32_t extensions, int32_t learn);
int32_t tji_session_commit(TJISession *session, size_t index);
const char *tji_session_history(const TJISession *session);
int32_t tji_session_reset(TJISession *session, const char *history);
int32_t tji_session_add_phrase(TJISession *session, const char *key, const char *text);

#ifdef __cplusplus
}
#endif
#endif
