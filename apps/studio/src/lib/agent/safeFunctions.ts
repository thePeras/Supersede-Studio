const AGGREGATES = [
  'count', 'sum', 'avg', 'min', 'max', 'stddev', 'stddev_pop', 'stddev_samp', 'stdev', 'stdevp', 'variance', 'var_pop',
  'var_samp', 'var', 'varp', 'bool_and', 'bool_or', 'every', 'bit_and', 'bit_or', 'bit_xor', 'array_agg', 'string_agg',
  'group_concat', 'listagg', 'json_agg', 'jsonb_agg', 'json_object_agg', 'jsonb_object_agg', 'json_arrayagg',
  'json_objectagg', 'json_group_array', 'json_group_object', 'xmlagg', 'percentile_cont', 'percentile_disc', 'mode',
  'median', 'corr', 'covar_pop', 'covar_samp', 'regr_slope', 'regr_intercept', 'regr_count', 'regr_r2', 'checksum_agg',
  'count_big', 'grouping', 'grouping_id', 'any_value', 'approx_count_distinct', 'approx_quantiles', 'approx_top_count',
  'countif', 'logical_and', 'logical_or', 'array_concat_agg', 'total',
]

const WINDOW = [
  'row_number', 'rank', 'dense_rank', 'percent_rank', 'cume_dist', 'ntile', 'lag', 'lead', 'first_value', 'last_value',
  'nth_value',
]

const CONDITIONAL = [
  'coalesce', 'nullif', 'greatest', 'least', 'ifnull', 'isnull', 'nvl', 'nvl2', 'iif', 'if', 'choose', 'decode', 'num_nonnulls',
  'num_nulls',
]

const STRING = [
  'lower', 'upper', 'lcase', 'ucase', 'initcap', 'length', 'char_length', 'character_length', 'octet_length', 'bit_length',
  'len', 'datalength', 'concat', 'concat_ws', 'substr', 'substring', 'substring_index', 'mid', 'left', 'right', 'trim',
  'ltrim', 'rtrim', 'btrim', 'lpad', 'rpad', 'replace', 'translate', 'reverse', 'repeat', 'replicate', 'space', 'position',
  'strpos', 'instr', 'locate', 'charindex', 'patindex', 'split_part', 'string_to_array', 'array_to_string', 'format',
  'printf', 'quote_ident', 'quote_literal', 'quote_nullable', 'quote', 'ascii', 'chr', 'char', 'nchar', 'unicode',
  'to_hex', 'hex', 'unhex', 'md5', 'sha1', 'sha2', 'sha224', 'sha256', 'sha384', 'sha512', 'crc32', 'to_base64',
  'from_base64', 'encode', 'decode', 'regexp_replace', 'regexp_matches', 'regexp_match', 'regexp_like', 'regexp_substr',
  'regexp_instr', 'regexp_count', 'regexp_split_to_array', 'regexp_contains', 'regexp_extract', 'regexp_extract_all',
  'starts_with', 'ends_with', 'stuff', 'soundex', 'difference', 'levenshtein', 'similarity', 'string_escape',
  'field', 'find_in_set', 'elt', 'insert', 'collate', 'convert', 'normalize', 'unistr', 'glob', 'like',
  'likelihood', 'unlikely', 'split',
]

const NUMERIC = [
  'abs', 'ceil', 'ceiling', 'floor', 'round', 'trunc', 'truncate', 'mod', 'div', 'power', 'pow', 'sqrt', 'cbrt', 'exp',
  'ln', 'log', 'log2', 'log10', 'sign', 'pi', 'degrees', 'radians', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
  'cot', 'random', 'rand', 'width_bucket', 'square', 'safe_divide', 'ieee_divide', 'conv', 'bin', 'oct', 'gcd', 'lcm',
  'scale', 'factorial', 'to_number', 'format_number',
]

const DATETIME = [
  'now', 'current_date', 'current_time', 'current_timestamp', 'localtime', 'localtimestamp', 'clock_timestamp',
  'statement_timestamp', 'transaction_timestamp', 'timeofday', 'getdate', 'getutcdate', 'sysdatetime', 'sysutcdatetime',
  'sysdatetimeoffset', 'curdate', 'curtime', 'sysdate', 'utc_date', 'utc_time', 'utc_timestamp', 'unix_timestamp',
  'from_unixtime', 'date_trunc', 'date_part', 'datepart', 'datename', 'extract', 'age', 'to_char', 'to_date',
  'to_timestamp', 'make_date', 'make_time', 'make_timestamp', 'make_timestamptz', 'make_interval', 'justify_days',
  'justify_hours', 'justify_interval', 'date_add', 'date_sub', 'datediff', 'dateadd', 'datediff_big', 'date_diff',
  'timestampdiff', 'timestampadd', 'date_format', 'str_to_date', 'time_format', 'year', 'month', 'day', 'dayofweek',
  'dayofmonth', 'dayofyear', 'weekday', 'week', 'weekofyear', 'quarter', 'hour', 'minute', 'second', 'microsecond',
  'last_day', 'eomonth', 'datefromparts', 'datetimefromparts', 'timefromparts', 'switchoffset', 'todatetimeoffset',
  'date', 'time', 'datetime', 'timestamp', 'julianday', 'unixepoch', 'strftime', 'timediff', 'isdate', 'format_date',
  'format_datetime', 'format_timestamp', 'format_time', 'parse_date', 'parse_datetime', 'parse_timestamp', 'parse_time',
  'timestamp_trunc', 'datetime_trunc', 'time_trunc', 'timestamp_add', 'timestamp_sub', 'timestamp_diff', 'datetime_add',
  'datetime_sub', 'datetime_diff', 'time_add', 'time_sub', 'time_diff', 'timestamp_seconds', 'timestamp_millis',
  'timestamp_micros', 'unix_seconds', 'unix_millis', 'unix_micros', 'unix_date', 'date_from_unix_date', 'convert_tz',
  'period_add', 'period_diff', 'to_days', 'from_days', 'sec_to_time', 'time_to_sec', 'makedate', 'maketime', 'monthname',
  'dayname', 'yearweek', 'isfinite', 'generate_date_array', 'generate_timestamp_array', 'date_bin', 'timezone',
]

const JSON_FUNCTIONS = [
  'to_json', 'to_jsonb', 'row_to_json', 'array_to_json', 'json_build_object', 'jsonb_build_object', 'json_build_array',
  'jsonb_build_array', 'json_object', 'jsonb_object', 'json_array', 'json_array_length', 'jsonb_array_length',
  'json_extract_path', 'jsonb_extract_path', 'json_extract_path_text', 'jsonb_extract_path_text', 'json_typeof',
  'jsonb_typeof', 'jsonb_pretty', 'jsonb_strip_nulls', 'json_strip_nulls', 'jsonb_set', 'jsonb_insert',
  'jsonb_path_query', 'jsonb_path_query_array', 'jsonb_path_query_first', 'jsonb_path_exists', 'jsonb_path_match',
  'json_extract', 'json_unquote', 'json_contains', 'json_contains_path', 'json_keys', 'json_length', 'json_type',
  'json_valid', 'json_quote', 'json_search', 'json_value', 'json_query', 'json_set', 'json_insert', 'json_replace',
  'json_remove', 'json_merge_patch', 'json_merge_preserve', 'json_pretty', 'json_depth', 'json_overlaps', 'json_table',
  'json_array_append', 'json_array_insert', 'json_patch', 'json_quote', 'json_valid', 'isjson', 'json_modify',
  'json_extract_scalar', 'json_extract_array', 'json_extract_string_array', 'json_query_array', 'json_value_array',
  'parse_json', 'to_json_string',
]

const ARRAYS = [
  'array_length', 'array_upper', 'array_lower', 'array_ndims', 'array_dims', 'array_position', 'array_positions',
  'array_append', 'array_prepend', 'array_cat', 'array_remove', 'array_replace', 'cardinality', 'array_reverse',
  'array_to_string', 'array', 'array_concat', 'array_includes', 'array_contains', 'generate_array', 'safe_offset',
  'safe_ordinal', 'offset', 'ordinal',
]

const TYPES_AND_NETWORK = [
  'cast', 'try_cast', 'safe_cast', 'try_convert', 'parse', 'try_parse', 'typeof', 'pg_typeof', 'format_type', 'host',
  'masklen', 'netmask', 'network', 'inet_aton', 'inet_ntoa', 'uuid', 'gen_random_uuid', 'uuid_generate_v4', 'newid',
  'newsequentialid', 'generate_uuid', 'uuid_short', 'bin_to_uuid', 'uuid_to_bin', 'hashtext', 'farm_fingerprint',
  'zeroblob', 'randomblob',
]

const CATALOG = [
  'version', 'current_database', 'current_schema', 'current_schemas', 'current_user', 'session_user', 'current_role',
  'user', 'system_user', 'database', 'schema', 'current_catalog', 'current_setting', 'pg_backend_pid',
  'pg_postmaster_start_time', 'inet_server_addr', 'inet_server_port', 'pg_size_pretty', 'pg_size_bytes',
  'pg_relation_size', 'pg_total_relation_size', 'pg_table_size', 'pg_indexes_size', 'pg_database_size',
  'pg_tablespace_size', 'pg_column_size', 'pg_get_viewdef', 'pg_get_indexdef', 'pg_get_constraintdef',
  'pg_get_triggerdef', 'pg_get_functiondef', 'pg_get_function_arguments', 'pg_get_function_result',
  'pg_get_function_identity_arguments', 'pg_get_expr', 'pg_get_serial_sequence', 'pg_get_userbyid', 'pg_get_keywords',
  'pg_table_is_visible', 'pg_type_is_visible', 'pg_function_is_visible', 'obj_description', 'col_description',
  'shobj_description', 'has_table_privilege', 'has_column_privilege', 'has_schema_privilege', 'has_database_privilege',
  'has_function_privilege', 'has_sequence_privilege', 'pg_has_role', 'pg_is_in_recovery', 'pg_last_xact_replay_timestamp',
  'pg_current_wal_lsn', 'pg_wal_lsn_diff', 'txid_current_if_assigned', 'pg_encoding_to_char', 'to_regclass',
  'to_regtype', 'to_regproc', 'currval', 'pg_relation_filepath', 'pg_stat_get_live_tuples', 'pg_stat_get_dead_tuples',
  'pg_get_partkeydef', 'pg_partition_tree', 'pg_partition_root', 'pg_get_statisticsobjdef', 'pg_get_ruledef',
  'pg_options_to_table', 'pg_blocking_pids', 'connection_id', 'found_rows', 'row_count',
  'schema_name', 'schema_id', 'object_id', 'object_name', 'object_schema_name', 'objectproperty', 'objectpropertyex',
  'columnproperty', 'col_name', 'col_length', 'type_name', 'type_id', 'db_name', 'db_id', 'user_name', 'user_id',
  'suser_name', 'suser_sname', 'host_name', 'app_name', 'serverproperty', 'databasepropertyex', 'is_member',
  'is_srvrolemember', 'has_perms_by_name', 'scope_identity', 'ident_current', 'ident_seed', 'ident_incr', 'error_message',
  'error_number', 'session_context', 'original_login', 'sqlite_version', 'sqlite_source_id', 'changes', 'total_changes',
  'last_insert_rowid', 'session_user', 'charset', 'collation', 'coercibility',
]

const TABLE_FUNCTIONS = [
  'generate_series', 'unnest', 'json_each', 'jsonb_each', 'json_each_text', 'jsonb_each_text', 'json_array_elements',
  'jsonb_array_elements', 'json_array_elements_text', 'jsonb_array_elements_text', 'json_to_record', 'jsonb_to_record',
  'json_to_recordset', 'jsonb_to_recordset', 'json_populate_record', 'jsonb_populate_record', 'json_populate_recordset',
  'jsonb_populate_recordset', 'json_object_keys', 'jsonb_object_keys', 'regexp_split_to_table', 'string_to_table',
  'json_tree', 'pragma_table_info', 'pragma_table_xinfo', 'pragma_index_list', 'pragma_index_info', 'pragma_index_xinfo',
  'pragma_foreign_key_list', 'pragma_database_list', 'string_split', 'openjson', 'generate_subscripts', 'pg_get_keywords',
]

export const SAFE_FUNCTIONS = new Set<string>([
  ...AGGREGATES, ...WINDOW, ...CONDITIONAL, ...STRING, ...NUMERIC, ...DATETIME, ...JSON_FUNCTIONS, ...ARRAYS,
  ...TYPES_AND_NETWORK, ...CATALOG, ...TABLE_FUNCTIONS,
])

export const SYSTEM_SCHEMAS = new Set<string>(['pg_catalog', 'sys', 'safe', 'information_schema', 'main'])
