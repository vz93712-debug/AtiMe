# Правила R8 для приложений, которые подключают atime-core-native.
# build.gradle ссылается на этот файл через consumerProguardFiles, поэтому он
# должен существовать, даже пустой: иначе release-сборка падает на
# mergeReleaseConsumerProguardFiles. Своих правил модулю пока не нужно:
# Kotlin-классы Turbo Module сохраняет кодген React Native.
