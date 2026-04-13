#include <jni.h>
#include <unistd.h>
#include <fcntl.h>
#include <stdlib.h>
#include <string.h>
#include <android/log.h>

#define LOG_TAG "ProcessRunner"
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

extern "C" JNIEXPORT jint JNICALL
Java_com_testdpi_TestDpiVpnService_startNativeProcess(JNIEnv *env, jobject thiz, jobjectArray cmdArray, jint preserveFd, jintArray pipes) {
    int pipe_stdout[2];
    int pipe_stderr[2];

    if (pipe(pipe_stdout) != 0 || pipe(pipe_stderr) != 0) {
        LOGE("Failed to create pipes");
        return -1;
    }

    pid_t pid = fork();
    if (pid == 0) {
        // Child process
        // Redirect stdout and stderr
        dup2(pipe_stdout[1], STDOUT_FILENO);
        dup2(pipe_stderr[1], STDERR_FILENO);

        // Close unused pipe ends
        close(pipe_stdout[0]);
        close(pipe_stderr[0]);
        close(pipe_stdout[1]);
        close(pipe_stderr[1]);

        // Remove O_CLOEXEC from preserveFd
        if (preserveFd > 0) {
            int flags = fcntl(preserveFd, F_GETFD);
            if (flags != -1) {
                fcntl(preserveFd, F_SETFD, flags & ~FD_CLOEXEC);
            }
        }

        // Prepare arguments
        int argc = env->GetArrayLength(cmdArray);
        char **argv = (char **)malloc((argc + 1) * sizeof(char *));
        for (int i = 0; i < argc; i++) {
            jstring str = (jstring)env->GetObjectArrayElement(cmdArray, i);
            const char *rawStr = env->GetStringUTFChars(str, 0);
            argv[i] = strdup(rawStr);
            env->ReleaseStringUTFChars(str, rawStr);
        }
        argv[argc] = NULL;

        // Execute
        execv(argv[0], argv);

        // If execv fails
        LOGE("execv failed");
        exit(1);
    } else if (pid > 0) {
        // Parent process
        // Close unused write ends
        close(pipe_stdout[1]);
        close(pipe_stderr[1]);

        // Return pipe read ends to Java
        jint pipeFds[2];
        pipeFds[0] = pipe_stdout[0];
        pipeFds[1] = pipe_stderr[0];
        env->SetIntArrayRegion(pipes, 0, 2, pipeFds);

        return pid;
    } else {
        // Fork failed
        LOGE("fork failed");
        return -1;
    }
}
