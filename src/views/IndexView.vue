<template>
  <div class="index-view">
    <h1>Index View</h1>

    <div style="border: 1px solid blue; padding: 10px">
      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.index-view {
  border: 1px solid red;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  flex-grow: 1;
}
</style>
