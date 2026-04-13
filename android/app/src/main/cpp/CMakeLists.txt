cmake_minimum_required(VERSION 3.10.2)

project("process_runner")

add_library(
        process_runner
        SHARED
        process_runner.cpp)

find_library(
        log-lib
        log)

target_link_libraries(
        process_runner
        ${log-lib})
