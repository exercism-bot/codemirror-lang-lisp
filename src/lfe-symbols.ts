// The Erlang functions offered by `lfe()` completion: the BIFs that LFE
// calls without a module, and the functions of the common modules, with
// their arities. Erlang/OTP 28 wrote this file with
// `scripts/lfe-symbols.escript`, which says how to run it.

export const bifs: readonly string[] = [
  "abs/1", "alias/0/1", "apply/2/3", "atom_to_binary/1/2", "atom_to_list/1",
  "binary_part/2/3", "binary_to_atom/1/2", "binary_to_existing_atom/1/2",
  "binary_to_float/1", "binary_to_integer/1/2", "binary_to_list/1/3",
  "binary_to_term/1/2", "bit_size/1", "bitstring_to_list/1", "byte_size/1",
  "ceil/1", "check_old_code/1", "check_process_code/2/3", "date/0",
  "delete_module/1", "demonitor/1/2", "disconnect_node/1", "element/2",
  "erase/0/1", "error/1/2/3", "exit/1/2/3", "float/1", "float_to_binary/1/2",
  "float_to_list/1/2", "floor/1", "garbage_collect/0/1/2", "get/0/1",
  "get_keys/0/1", "group_leader/0/2", "halt/0/1/2", "hd/1",
  "integer_to_binary/1/2", "integer_to_list/1/2", "iolist_size/1",
  "iolist_to_binary/1", "is_alive/0", "is_atom/1", "is_binary/1",
  "is_bitstring/1", "is_boolean/1", "is_float/1", "is_function/1/2",
  "is_integer/1", "is_list/1", "is_map/1", "is_map_key/2", "is_number/1",
  "is_pid/1", "is_port/1", "is_process_alive/1", "is_record/2/3",
  "is_reference/1", "is_tuple/1", "length/1", "link/1/2", "list_to_atom/1",
  "list_to_binary/1", "list_to_bitstring/1", "list_to_existing_atom/1",
  "list_to_float/1", "list_to_integer/1/2", "list_to_pid/1", "list_to_port/1",
  "list_to_ref/1", "list_to_tuple/1", "load_module/2", "make_ref/0",
  "map_get/2", "map_size/1", "max/2", "min/2", "module_loaded/1",
  "monitor/2/3", "monitor_node/2", "node/0/1", "nodes/0/1/2", "now/0",
  "open_port/2", "pid_to_list/1", "port_close/1", "port_command/2/3",
  "port_connect/2", "port_control/3", "port_to_list/1", "pre_loaded/0",
  "process_flag/2/3", "process_info/1/2", "processes/0", "purge_module/1",
  "put/2", "ref_to_list/1", "register/2", "registered/0", "round/1", "self/0",
  "setelement/3", "size/1", "spawn/1/2/3/4", "spawn_link/1/2/3/4",
  "spawn_monitor/1/2/3/4", "spawn_opt/2/3/4/5", "spawn_request/1/2/3/4/5",
  "spawn_request_abandon/1", "split_binary/2", "statistics/1",
  "term_to_binary/1/2", "term_to_iovec/1/2", "throw/1", "time/0", "tl/1",
  "trunc/1", "tuple_size/1", "tuple_to_list/1", "unalias/1", "unlink/1",
  "unregister/1", "whereis/1"
]

export const moduleFunctions: Record<string, readonly string[]> = {
  lists: [
    "all/2", "any/2", "append/1/2", "concat/1", "delete/2", "droplast/1",
    "dropwhile/2", "duplicate/2", "enumerate/1/2/3", "filter/2", "filtermap/2",
    "flatlength/1", "flatmap/2", "flatten/1/2", "foldl/3", "foldr/3",
    "foreach/2", "join/2", "keydelete/3", "keyfind/3", "keymap/3", "keymember/3",
    "keymerge/3", "keyreplace/4", "keysearch/3", "keysort/2", "keystore/4",
    "keytake/3", "last/1", "map/2", "mapfoldl/3", "mapfoldr/3", "max/1",
    "member/2", "merge/1/2/3", "merge3/3", "min/1", "nth/2", "nthtail/2",
    "partition/2", "prefix/2", "reverse/1/2", "search/2", "seq/2/3", "sort/1/2",
    "split/2", "splitwith/2", "sublist/2/3", "subtract/2", "suffix/2", "sum/1",
    "takewhile/2", "ukeymerge/3", "ukeysort/2", "umerge/1/2/3", "umerge3/3",
    "uniq/1/2", "unzip/1", "unzip3/1", "usort/1/2", "zip/2/3", "zip3/3/4",
    "zipwith/3/4", "zipwith3/4/5"
  ],
  maps: [
    "filter/2", "filtermap/2", "find/2", "fold/3", "foreach/2", "from_keys/2",
    "from_list/1", "get/2/3", "groups_from_list/2/3", "intersect/2",
    "intersect_with/3", "is_key/2", "iterator/1/2", "keys/1", "map/2", "merge/2",
    "merge_with/3", "new/0", "next/1", "put/3", "remove/2", "size/1", "take/2",
    "to_list/1", "update/3", "update_with/3/4", "values/1", "with/2", "without/2"
  ],
  io: [
    "columns/0/1", "format/1/2/3", "fread/2/3", "fwrite/1/2/3", "get_chars/2/3",
    "get_line/1/2", "get_password/0", "getopts/0/1", "nl/0/1",
    "parse_erl_exprs/1/2/3/4", "parse_erl_form/1/2/3/4", "printable_range/0",
    "put_chars/1/2", "read/1/2/3/4", "rows/0/1", "scan_erl_exprs/1/2/3/4",
    "scan_erl_form/1/2/3/4", "setopts/1/2", "write/1/2"
  ],
  io_lib: [
    "bformat/2/3", "bfwrite/2/3", "build_text/1", "bwrite/2", "bwrite_string/3",
    "char_list/1", "deep_char_list/1", "deep_latin1_char_list/1", "format/2/3",
    "fread/2/3", "fwrite/2/3", "indentation/2", "latin1_char_list/1", "nl/0",
    "print/1/4", "printable_latin1_list/1", "printable_list/1",
    "printable_unicode_list/1", "scan_format/2", "unscan_format/1", "write/1/2",
    "write_atom/1", "write_atom_as_latin1/1", "write_char/1",
    "write_char_as_latin1/1", "write_latin1_char/1", "write_latin1_string/1",
    "write_string/1", "write_string_as_latin1/1"
  ],
  string: [
    "casefold/1", "centre/2/3", "chars/2/3", "chomp/1", "chr/2", "concat/2",
    "copies/2", "cspan/2", "equal/2/3/4", "find/2/3", "is_empty/1",
    "jaro_similarity/2", "join/2", "left/2/3", "len/1", "length/1", "lexemes/2",
    "lowercase/1", "next_codepoint/1", "next_grapheme/1", "nth_lexeme/3",
    "pad/2/3/4", "prefix/2", "rchr/2", "replace/3/4", "reverse/1", "right/2/3",
    "rstr/2", "slice/2/3", "span/2", "split/2/3", "str/2", "strip/1/2/3",
    "sub_string/2/3", "sub_word/2/3", "substr/2/3", "take/2/3/4", "titlecase/1",
    "to_float/1", "to_graphemes/1", "to_integer/1", "to_lower/1", "to_upper/1",
    "tokens/2", "trim/1/2/3", "uppercase/1", "words/1/2"
  ],
  math: [
    "acos/1", "acosh/1", "asin/1", "asinh/1", "atan/1", "atan2/2", "atanh/1",
    "ceil/1", "cos/1", "cosh/1", "erf/1", "erfc/1", "exp/1", "floor/1", "fmod/2",
    "log/1", "log10/1", "log2/1", "pi/0", "pow/2", "sin/1", "sinh/1", "sqrt/1",
    "tan/1", "tanh/1", "tau/0"
  ],
  erlang: [
    "abs/1", "adler32/1/2", "adler32_combine/3", "alias/0/1", "append_element/2",
    "apply/2/3", "atom_to_binary/1/2", "atom_to_list/1", "binary_part/2/3",
    "binary_to_atom/1/2", "binary_to_existing_atom/1/2", "binary_to_float/1",
    "binary_to_integer/1/2", "binary_to_list/1/3", "binary_to_term/1/2",
    "bit_size/1", "bitstring_to_list/1", "bump_reductions/1", "byte_size/1",
    "cancel_timer/1/2", "ceil/1", "check_old_code/1", "check_process_code/2/3",
    "convert_time_unit/3", "crc32/1/2", "crc32_combine/3", "date/0",
    "decode_packet/3", "delete_element/2", "delete_module/1", "demonitor/1/2",
    "disconnect_node/1", "display/1", "dist_ctrl_get_data/1",
    "dist_ctrl_get_data_notification/1", "dist_ctrl_get_opt/2",
    "dist_ctrl_input_handler/2", "dist_ctrl_put_data/2", "dist_ctrl_set_opt/3",
    "element/2", "erase/0/1", "error/1/2/3", "exit/1/2/3", "external_size/1/2",
    "float/1", "float_to_binary/1/2", "float_to_list/1/2", "floor/1",
    "fun_info/1/2", "fun_to_list/1", "function_exported/3",
    "garbage_collect/0/1/2", "get/0/1", "get_cookie/0/1", "get_keys/0/1",
    "group_leader/0/2", "halt/0/1/2", "hd/1", "hibernate/0/3",
    "insert_element/3", "integer_to_binary/1/2", "integer_to_list/1/2",
    "iolist_size/1", "iolist_to_binary/1", "iolist_to_iovec/1", "is_alive/0",
    "is_atom/1", "is_binary/1", "is_bitstring/1", "is_boolean/1", "is_builtin/3",
    "is_float/1", "is_function/1/2", "is_integer/1", "is_list/1", "is_map/1",
    "is_map_key/2", "is_number/1", "is_pid/1", "is_port/1", "is_process_alive/1",
    "is_record/2/3", "is_reference/1", "is_tuple/1", "length/1", "link/1/2",
    "list_to_atom/1", "list_to_binary/1", "list_to_bitstring/1",
    "list_to_existing_atom/1", "list_to_float/1", "list_to_integer/1/2",
    "list_to_pid/1", "list_to_port/1", "list_to_ref/1", "list_to_tuple/1",
    "load_module/2", "load_nif/2", "loaded/0", "localtime/0",
    "localtime_to_universaltime/1/2", "make_ref/0", "make_tuple/2/3",
    "map_get/2", "map_size/1", "match_spec_test/3", "max/2", "md5/1",
    "md5_final/1", "md5_init/0", "md5_update/2", "memory/0/1", "min/2",
    "module_loaded/1", "monitor/2/3", "monitor_node/2/3", "monotonic_time/0/1",
    "nif_error/1/2", "node/0/1", "nodes/0/1/2", "now/0", "open_port/2",
    "phash/2", "phash2/1/2", "pid_to_list/1", "port_call/3", "port_close/1",
    "port_command/2/3", "port_connect/2", "port_control/3", "port_info/1/2",
    "port_to_list/1", "ports/0", "pre_loaded/0", "process_display/2",
    "process_flag/2/3", "process_info/1/2", "processes/0",
    "processes_iterator/0", "processes_next/1", "purge_module/1", "put/2",
    "raise/3", "read_timer/1/2", "ref_to_list/1", "register/2", "registered/0",
    "resume_process/1", "round/1", "self/0", "send/2/3", "send_after/3/4",
    "send_nosuspend/2/3", "set_cookie/1/2", "setelement/3", "size/1",
    "spawn/1/2/3/4", "spawn_link/1/2/3/4", "spawn_monitor/1/2/3/4",
    "spawn_opt/2/3/4/5", "spawn_request/1/2/3/4/5", "spawn_request_abandon/1",
    "split_binary/2", "start_timer/3/4", "statistics/1", "suspend_process/1/2",
    "system_flag/2", "system_info/1", "system_monitor/0/1/2",
    "system_profile/0/2", "system_time/0/1", "term_to_binary/1/2",
    "term_to_iovec/1/2", "throw/1", "time/0", "time_offset/0/1", "timestamp/0",
    "tl/1", "trace/3", "trace_delivered/1", "trace_info/2", "trace_pattern/2/3",
    "trunc/1", "tuple_size/1", "tuple_to_list/1", "unalias/1",
    "unique_integer/0/1", "universaltime/0", "universaltime_to_localtime/1",
    "unlink/1", "unregister/1", "whereis/1", "yield/0"
  ],
  proplists: [
    "append_values/2", "compact/1", "delete/2", "expand/2", "from_map/1",
    "get_all_values/2", "get_bool/2", "get_keys/1", "get_value/2/3",
    "is_defined/2", "lookup/2", "lookup_all/2", "normalize/2", "property/1/2",
    "split/2", "substitute_aliases/2", "substitute_negations/2", "to_map/1/2",
    "unfold/1"
  ],
  sets: [
    "add_element/2", "del_element/2", "filter/2", "filtermap/2", "fold/3",
    "from_list/1/2", "intersection/1/2", "is_disjoint/2", "is_element/2",
    "is_empty/1", "is_equal/2", "is_set/1", "is_subset/2", "map/2", "new/0/1",
    "size/1", "subtract/2", "to_list/1", "union/1/2"
  ],
  ordsets: [
    "add_element/2", "del_element/2", "filter/2", "filtermap/2", "fold/3",
    "from_list/1", "intersection/1/2", "is_disjoint/2", "is_element/2",
    "is_empty/1", "is_equal/2", "is_set/1", "is_subset/2", "map/2", "new/0",
    "size/1", "subtract/2", "to_list/1", "union/1/2"
  ],
  orddict: [
    "append/3", "append_list/3", "erase/2", "fetch/2", "fetch_keys/1",
    "filter/2", "find/2", "fold/3", "from_list/1", "is_empty/1", "is_key/2",
    "map/2", "merge/3", "new/0", "size/1", "store/3", "take/2", "to_list/1",
    "update/3/4", "update_counter/3"
  ],
  dict: [
    "append/3", "append_list/3", "erase/2", "fetch/2", "fetch_keys/1",
    "filter/2", "find/2", "fold/3", "from_list/1", "is_empty/1", "is_key/2",
    "map/2", "merge/3", "new/0", "size/1", "store/3", "take/2", "to_list/1",
    "update/3/4", "update_counter/3"
  ],
  binary: [
    "at/2", "bin_to_list/1/2/3", "compile_pattern/1", "copy/1/2", "decode_hex/1",
    "decode_unsigned/1/2", "encode_hex/1/2", "encode_unsigned/1/2", "first/1",
    "join/2", "last/1", "list_to_bin/1", "longest_common_prefix/1",
    "longest_common_suffix/1", "match/2/3", "matches/2/3", "part/2/3",
    "referenced_byte_size/1", "replace/3/4", "split/2/3"
  ],
  unicode: [
    "bom_to_encoding/1", "characters_to_binary/1/2/3", "characters_to_list/1/2",
    "characters_to_nfc_binary/1", "characters_to_nfc_list/1",
    "characters_to_nfd_binary/1", "characters_to_nfd_list/1",
    "characters_to_nfkc_binary/1", "characters_to_nfkc_list/1",
    "characters_to_nfkd_binary/1", "characters_to_nfkd_list/1",
    "encoding_to_bom/1"
  ],
  timer: [
    "apply_after/2/3/4", "apply_interval/2/3/4", "apply_repeatedly/2/3/4",
    "cancel/1", "exit_after/2/3", "hms/3", "hours/1", "kill_after/1/2",
    "minutes/1", "now_diff/2", "seconds/1", "send_after/2/3",
    "send_interval/2/3", "sleep/1", "start/0", "tc/1/2/3/4"
  ],
  queue: [
    "all/2", "any/2", "cons/2", "daeh/1", "delete/2", "delete_r/2",
    "delete_with/2", "delete_with_r/2", "drop/1", "drop_r/1", "filter/2",
    "filtermap/2", "fold/3", "from_list/1", "get/1", "get_r/1", "head/1", "in/2",
    "in_r/2", "init/1", "is_empty/1", "is_queue/1", "join/2", "lait/1", "last/1",
    "len/1", "liat/1", "member/2", "new/0", "out/1", "out_r/1", "peek/1",
    "peek_r/1", "reverse/1", "snoc/2", "split/2", "tail/1", "to_list/1"
  ],
  array: [
    "default/1", "fix/1", "foldl/3", "foldr/3", "from_list/1/2",
    "from_orddict/1/2", "get/2", "is_array/1", "is_fix/1", "map/2", "new/0/1/2",
    "relax/1", "reset/2", "resize/1/2", "set/3", "size/1", "sparse_foldl/3",
    "sparse_foldr/3", "sparse_map/2", "sparse_size/1", "sparse_to_list/1",
    "sparse_to_orddict/1", "to_list/1", "to_orddict/1"
  ],
  gb_trees: [
    "balance/1", "delete/2", "delete_any/2", "empty/0", "enter/3",
    "from_orddict/1", "get/2", "insert/3", "is_defined/2", "is_empty/1",
    "iterator/1/2", "iterator_from/2/3", "keys/1", "larger/2", "largest/1",
    "lookup/2", "map/2", "next/1", "size/1", "smaller/2", "smallest/1", "take/2",
    "take_any/2", "take_largest/1", "take_smallest/1", "to_list/1", "update/3",
    "values/1"
  ],
  gb_sets: [
    "add/2", "add_element/2", "balance/1", "del_element/2", "delete/2",
    "delete_any/2", "difference/2", "empty/0", "filter/2", "filtermap/2",
    "fold/3", "from_list/1", "from_ordset/1", "insert/2", "intersection/1/2",
    "is_disjoint/2", "is_element/2", "is_empty/1", "is_equal/2", "is_member/2",
    "is_set/1", "is_subset/2", "iterator/1/2", "iterator_from/2/3", "larger/2",
    "largest/1", "map/2", "new/0", "next/1", "singleton/1", "size/1",
    "smaller/2", "smallest/1", "subtract/2", "take_largest/1", "take_smallest/1",
    "to_list/1", "union/1/2"
  ],
  calendar: [
    "date_to_gregorian_days/1/3", "datetime_to_gregorian_seconds/1",
    "day_of_the_week/1/3", "gregorian_days_to_date/1",
    "gregorian_seconds_to_datetime/1", "is_leap_year/1", "iso_week_number/0/1",
    "last_day_of_the_month/2", "local_time/0", "local_time_to_system_time/1/2",
    "local_time_to_universal_time/1", "local_time_to_universal_time_dst/1",
    "now_to_datetime/1", "now_to_local_time/1", "now_to_universal_time/1",
    "rfc3339_to_system_time/1/2", "seconds_to_daystime/1", "seconds_to_time/1",
    "system_time_to_local_time/2", "system_time_to_rfc3339/1/2",
    "system_time_to_universal_time/2", "time_difference/2", "time_to_seconds/1",
    "universal_time/0", "universal_time_to_local_time/1",
    "universal_time_to_system_time/1/2", "valid_date/1/3"
  ],
  re: [
    "compile/1/2", "inspect/2", "replace/3/4", "run/2/3", "split/2/3",
    "version/0"
  ],
  rand: [
    "bytes/1", "bytes_s/2", "export_seed/0", "export_seed_s/1", "exsp_jump/1",
    "exsp_next/1", "jump/0/1", "mwc59/1", "mwc59_float/1", "mwc59_seed/0/1",
    "mwc59_value/1", "mwc59_value32/1", "normal/0/2", "normal_s/1/3", "seed/1/2",
    "seed_s/1/2", "splitmix64_next/1", "uniform/0/1", "uniform_real/0",
    "uniform_real_s/1", "uniform_s/1/2"
  ],
  gen_server: [
    "abcast/2/3", "call/2/3", "cast/2", "check_response/2/3", "enter_loop/3/4/5",
    "multi_call/2/3/4", "receive_response/2/3", "reply/2", "reqids_add/3",
    "reqids_new/0", "reqids_size/1", "reqids_to_list/1", "send_request/2/4",
    "start/3/4", "start_link/3/4", "start_monitor/3/4", "stop/1/3",
    "wait_response/2/3"
  ],
  ets: [
    "all/0", "delete/1/2", "delete_all_objects/1", "delete_object/2",
    "file2tab/1/2", "first/1", "first_lookup/1", "foldl/3", "foldr/3",
    "from_dets/2", "fun2ms/1", "give_away/3", "i/0/1", "info/1/2",
    "init_table/2", "insert/2", "insert_new/2", "is_compiled_ms/1", "last/1",
    "last_lookup/1", "lookup/2", "lookup_element/3/4", "match/1/2/3",
    "match_delete/2", "match_object/1/2/3", "match_spec_compile/1",
    "match_spec_run/2", "member/2", "new/2", "next/2", "next_lookup/2", "prev/2",
    "prev_lookup/2", "rename/2", "repair_continuation/2", "safe_fixtable/2",
    "select/1/2/3", "select_count/2", "select_delete/2", "select_replace/2",
    "select_reverse/1/2/3", "setopts/2", "slot/2", "tab2file/2/3", "tab2list/1",
    "tabfile_info/1", "table/1/2", "take/2", "test_ms/2", "to_dets/2",
    "update_counter/3/4", "update_element/3/4", "whereis/1"
  ]
}
