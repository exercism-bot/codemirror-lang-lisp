#!/usr/bin/env escript
%% Lists the Erlang functions offered by `lfe()` completion, for
%% `src/lfe-symbols.ts`. Run it from the repository root with Erlang/OTP 27 or
%% later, which keeps the documentation in the modules:
%%
%%   escript scripts/lfe-symbols.escript > src/lfe-symbols.ts
%%
%% It writes the BIFs that LFE calls without a module (those that
%% `erl_internal:bif/2` names) and the exported functions of the modules in
%% `modules()`. Functions marked hidden in the documentation are left out.

modules() ->
  [lists, maps, io, io_lib, string, math, erlang, proplists, sets, ordsets,
   orddict, dict, binary, unicode, timer, queue, array, gb_trees, gb_sets,
   calendar, re, rand, gen_server, ets].

main(_) ->
  io:format("// The Erlang functions offered by `lfe()` completion: the BIFs that LFE~n"
            "// calls without a module, and the functions of the common modules, with~n"
            "// their arities. Erlang/OTP ~s wrote this file with~n"
            "// `scripts/lfe-symbols.escript`, which says how to run it.~n~n",
            [erlang:system_info(otp_release)]),
  Bifs = [{N, A} || {N, A} <- visible(erlang), erl_internal:bif(N, A)],
  io:format("export const bifs: readonly string[] = ~s~n~n", [list(group(Bifs))]),
  io:format("export const moduleFunctions: Record<string, readonly string[]> = {~n"),
  Present = [M || M <- modules(), code:ensure_loaded(M) =:= {module, M}],
  Entries = [io_lib:format("  ~s: ~s", [M, indent(list(group(visible(M))))]) || M <- Present],
  io:format("~s~n}~n", [lists:join(",\n", Entries)]).

%% The exported functions of a module without the hidden ones.
visible(M) ->
  Hidden = case code:get_doc(M) of
    {ok, {docs_v1, _, _, _, _, _, Docs}} ->
      [{N, A} || {{function, N, A}, _, _, D, _} <- Docs, D =:= hidden];
    _ -> []
  end,
  [{N, A} || {N, A} <- M:module_info(exports),
             N =/= module_info, N =/= behaviour_info,
             not lists:member({N, A}, Hidden),
             hd(atom_to_list(N)) =/= $$].

%% Each name once, as "name/1/2" when it has several arities.
group(Funs) ->
  Names = lists:usort([N || {N, _} <- Funs]),
  [atom_to_list(N) ++ lists:append(["/" ++ integer_to_list(A) || A <- lists:usort([A || {M, A} <- Funs, M =:= N])])
   || N <- Names].

list(Strings) ->
  Quoted = ["\"" ++ S ++ "\"" || S <- Strings],
  "[\n" ++ wrap(Quoted, "  ", []) ++ "\n]".

wrap([], Line, Acc) -> lists:append(lists:reverse([string:trim(Line, trailing) | Acc]));
wrap([S | Rest], Line, Acc) ->
  Next = case Rest of [] -> S; _ -> S ++ "," end,
  case length(Line) + length(Next) + 1 > 80 andalso Line =/= "  " of
    true -> wrap([S | Rest], "  ", [string:trim(Line, trailing) ++ "\n" | Acc]);
    false -> wrap(Rest, Line ++ Next ++ " ", Acc)
  end.

indent(S) -> string:replace(S, "\n", "\n  ", all).
